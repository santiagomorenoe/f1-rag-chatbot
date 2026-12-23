import { DataAPIClient } from "@datastax/astra-db-ts";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import "dotenv/config";
import puppeteer from "puppeteer";
import { embedMany } from "ai";

type SimilarityMetric = "cosine" | "euclidean" | "dot_product";

const getRequiredEnv = (name: string): string => {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
};

const ASTRA_DB_NAMESPACE = getRequiredEnv("ASTRA_DB_NAMESPACE");
const ASTRA_DB_COLLECTION = getRequiredEnv("ASTRA_DB_COLLECTION");
const ASTRA_DB_API_ENDPOINT = getRequiredEnv("ASTRA_DB_API_ENDPOINT");
const ASTRA_DB_APPLICATION_TOKEN = getRequiredEnv("ASTRA_DB_APPLICATION_TOKEN");
const AI_GATEWAY_API_KEY = getRequiredEnv("AI_GATEWAY_API_KEY");

const EMBEDDING_DIMENSION = 1024;
const MODEL = "amazon/titan-embed-text-v2";
const BATCH_SIZE = 32;

type AstraDoc = {
	$vector: number[];
	text: string;
	sourceUrl: string,
	chunkIndex: number;
}

const f1Data = [
	"https://en.wikipedia.org/wiki/Formula_One",
	"https://en.wikipedia.org/wiki/Formula_One_World_Championship",
	"https://en.wikipedia.org/wiki/List_of_Formula_One_drivers",
	"https://en.wikipedia.org/wiki/List_of_Formula_One_circuits",
	"https://en.wikipedia.org/wiki/List_of_Formula_One_races",
];

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = client.db(ASTRA_DB_API_ENDPOINT, { keyspace: ASTRA_DB_NAMESPACE });

const splitter = new RecursiveCharacterTextSplitter({
	chunkSize: 512,
	chunkOverlap: 64,
});

const createCollection = async (similarityMetric: SimilarityMetric = "dot_product") => {
	await db.createCollection(ASTRA_DB_COLLECTION, {
		vector: {
			dimension: EMBEDDING_DIMENSION,
			metric: similarityMetric,
		},
	});
};

const loadSampleData = async () => {
	const collection = db.collection<AstraDoc>(ASTRA_DB_COLLECTION);
	const failures: Array<{ url: string; error: string }> = [];

	for (const url of f1Data) {
		try {
			const content = await scrapePage(url);
			if (!content.trim()) {
				console.warn(`[skip] Sin contenido en ${url}`);
				failures.push({ url, error: "empty content" });
				continue;
			}

			const rawChunks = await splitter.splitText(content);
			const chunks = rawChunks.map((c) => c.trim()).filter(Boolean);
			if (chunks.length === 0) {
				continue;
			}

			let storedCount = 0;

			for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
				const batchChunks = chunks.slice(i, i + BATCH_SIZE);

				const { embeddings } = await embedMany({
					model: MODEL,
					values: batchChunks,
					maxParallelCalls: 2,
					providerOptions: {
						bedrock: {
							dimension: EMBEDDING_DIMENSION,
							normalize: true,
						}
					}
				})

				const docs: AstraDoc[] = batchChunks.map((text, idx) => {
					const vector = embeddings[idx];
					if (!vector || vector.length !== EMBEDDING_DIMENSION) {
						throw new Error(
							`Invalid embedding for chunk ${i + idx} of ${url}: expected ${EMBEDDING_DIMENSION} dimensions`,
						);
					}
					return {
						$vector: vector,
						text,
						sourceUrl: url,
						chunkIndex: i + idx
					};
				});

				const res = await collection.insertMany(docs, { ordered: false });
				storedCount += res.insertedCount ?? docs.length;
			}
			console.log(`Stored ${storedCount} chunks from ${url}`);
		} catch (error: unknown) {
			console.error(`[fail] ${url}:`, error);
			failures.push({ url, error: (error as Error).message });
		}
	}
	if (failures.length > 0) {
		console.warn("Some URLs failed to process:");
		failures.forEach(f => console.warn(`- ${f.url}: ${f.error}`));
	}
}

const scrapePage = async (url: string): Promise<string> => {
	const browser = await puppeteer.launch({ headless: true });
	try {
		const page = await browser.newPage();
		await page.goto(url, { waitUntil: "domcontentloaded", timeout: 180_000 });
		return await page.evaluate(() => document.body.innerText);
	} finally {
		await browser.close();
	}
};

const main = async () => {
	await createCollection();
	await loadSampleData();
};

main().catch((error: unknown) => {
	console.error("Seed failed:", error);
	process.exitCode = 1;
});