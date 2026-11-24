import { generate } from "./llm.js";

const MAX_CHUNK_CHARS = 7000;

function normalizeName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function stripJsonFence(value) {
  return String(value || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function validateStructure(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.subjects)) {
    throw new Error("invalid_structure_json");
  }

  return {
    subjects: data.subjects.map((subject) => ({
      name: String(subject?.name || "").trim(),
      pages: Array.isArray(subject?.pages) ? subject.pages : [],
      confidence: ["high", "medium", "low"].includes(subject?.confidence)
        ? subject.confidence
        : "medium",
      status: subject?.status === "needs_review" ? "needs_review" : "extracted",
      chapters: Array.isArray(subject?.chapters)
        ? subject.chapters.map((chapter) => ({
            name: String(chapter?.name || "").trim(),
            pages: Array.isArray(chapter?.pages) ? chapter.pages : [],
            confidence: ["high", "medium", "low"].includes(chapter?.confidence)
              ? chapter.confidence
              : "medium",
            status: chapter?.status === "needs_review" ? "needs_review" : "extracted",
            topics: Array.isArray(chapter?.topics)
              ? chapter.topics.map((topic) => ({
                  name: String(topic?.name || "").trim(),
                  pages: Array.isArray(topic?.pages) ? topic.pages : [],
                  confidence: ["high", "medium", "low"].includes(topic?.confidence)
                    ? topic.confidence
                    : "medium",
                  status: topic?.status === "needs_review" ? "needs_review" : "extracted",
                  subtopics: Array.isArray(topic?.subtopics)
                    ? topic.subtopics.map((subtopic) => String(subtopic || "").trim()).filter(Boolean)
                    : [],
                }))
              : [],
          }))
        : [],
    })),
  };
}

function chunkPages(pages) {
  const chunks = [];
  let current = [];
  let size = 0;

  for (const page of pages) {
    const pageText = `--- Page ${page.pageNumber} ---\n${page.text}\n`;
    if (size + pageText.length > MAX_CHUNK_CHARS && current.length > 0) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(page);
    size += pageText.length;
  }

  if (current.length > 0) chunks.push(current);
  return chunks;
}

function assignIds(structure) {
  let subjectNumber = 0;
  let chapterNumber = 0;
  let topicNumber = 0;
  let subtopicNumber = 0;

  return {
    subjects: structure.subjects
      .filter((subject) => subject.name)
      .map((subject) => {
        subjectNumber += 1;
        const subjectId = `subject-${subjectNumber}`;
        return {
          id: subjectId,
          name: subject.name,
          pageReferences: subject.pages,
          confidence: subject.confidence,
          status: subject.status,
          chapters: subject.chapters
            .filter((chapter) => chapter.name)
            .map((chapter) => {
              chapterNumber += 1;
              const chapterId = `chapter-${chapterNumber}`;
              return {
                id: chapterId,
                name: chapter.name,
                pageReferences: chapter.pages,
                confidence: chapter.confidence,
                status: chapter.status,
                topics: chapter.topics
                  .filter((topic) => topic.name)
                  .map((topic) => {
                    topicNumber += 1;
                    const topicId = `topic-${topicNumber}`;
                    return {
                      id: topicId,
                      name: topic.name,
                      pageReferences: topic.pages,
                      confidence: topic.confidence,
                      status: topic.status,
                      subtopics: topic.subtopics.map((subtopic) => {
                        subtopicNumber += 1;
                        return {
                          id: `subtopic-${subtopicNumber}`,
                          name: subtopic,
                          pageReferences: topic.pages,
                          confidence: topic.confidence,
                          status: topic.status,
                        };
                      }),
                    };
                  }),
              };
            }),
        };
      }),
  };
}

function mergeStructures(structures) {
  const subjectsByName = new Map();

  for (const structure of structures) {
    for (const subject of structure.subjects) {
      const key = normalizeName(subject.name);
      if (!subjectsByName.has(key)) {
        subjectsByName.set(key, {
          name: subject.name,
          pages: [...subject.pages],
          confidence: subject.confidence,
          status: subject.status,
          chaptersByName: new Map(),
        });
      } else {
        const existing = subjectsByName.get(key);
        existing.pages = [...new Set([...existing.pages, ...subject.pages])];
        if (subject.status === "needs_review") existing.status = "needs_review";
      }

      const subjectEntry = subjectsByName.get(key);
      for (const chapter of subject.chapters) {
        const chapterKey = normalizeName(chapter.name);
        if (!subjectEntry.chaptersByName.has(chapterKey)) {
          subjectEntry.chaptersByName.set(chapterKey, {
            name: chapter.name,
            pages: [...chapter.pages],
            confidence: chapter.confidence,
            status: chapter.status,
            topicsByName: new Map(),
          });
        } else {
          const existingChapter = subjectEntry.chaptersByName.get(chapterKey);
          existingChapter.pages = [...new Set([...existingChapter.pages, ...chapter.pages])];
          if (chapter.status === "needs_review") existingChapter.status = "needs_review";
        }

        const chapterEntry = subjectEntry.chaptersByName.get(chapterKey);
        for (const topic of chapter.topics) {
          const topicKey = normalizeName(topic.name);
          if (!chapterEntry.topicsByName.has(topicKey)) {
            chapterEntry.topicsByName.set(topicKey, {
              name: topic.name,
              pages: [...topic.pages],
              confidence: topic.confidence,
              status: topic.status,
              subtopics: [...topic.subtopics],
            });
          } else {
            const existingTopic = chapterEntry.topicsByName.get(topicKey);
            existingTopic.pages = [...new Set([...existingTopic.pages, ...topic.pages])];
            existingTopic.subtopics = [...new Set([...existingTopic.subtopics, ...topic.subtopics])];
            if (topic.status === "needs_review") existingTopic.status = "needs_review";
          }
        }
      }
    }
  }

  return {
    subjects: [...subjectsByName.values()].map((subject) => ({
      name: subject.name,
      pages: subject.pages,
      confidence: subject.confidence,
      status: subject.status,
      chapters: [...subject.chaptersByName.values()].map((chapter) => ({
        name: chapter.name,
        pages: chapter.pages,
        confidence: chapter.confidence,
        status: chapter.status,
        topics: [...chapter.topicsByName.values()].map((topic) => ({
          name: topic.name,
          pages: topic.pages,
          confidence: topic.confidence,
          status: topic.status,
          subtopics: topic.subtopics,
        })),
      })),
    })),
  };
}

export async function extractSyllabusStructure({ text, pages }) {
  if (!text || text.trim().length === 0) {
    throw new Error("no_syllabus_text");
  }

  const chunks = chunkPages(pages && pages.length ? pages : [{ pageNumber: 1, text }]);
  const structures = [];

  for (const chunk of chunks) {
    const chunkText = chunk
      .map((page) => `--- Page ${page.pageNumber} ---\n${page.text}`)
      .join("\n\n");

    const raw = await generate({
      system:
        "Return ONLY valid JSON. No markdown, no comments, no text before or after. Schema: {\"subjects\":[{\"name\":\"string\",\"pages\":[1],\"confidence\":\"high|medium|low\",\"status\":\"extracted|needs_review\",\"chapters\":[{\"name\":\"string\",\"pages\":[1],\"confidence\":\"high|medium|low\",\"status\":\"extracted|needs_review\",\"topics\":[{\"name\":\"string\",\"pages\":[1],\"confidence\":\"high|medium|low\",\"status\":\"extracted|needs_review\",\"subtopics\":[\"string\"]}]}]}]}. Use empty arrays when information is unavailable. Do not invent subjects, chapters, topics, or subtopics. Mark unclear items as needs_review.",
      messages: [{ role: "user", content: chunkText }],
      temperature: 0.1,
      maxTokens: 600,
      format: "json",
    });

    let parsed;
    try {
      parsed = JSON.parse(stripJsonFence(raw));
    } catch {
      console.error("Syllabus structure JSON parse failed:", String(raw).slice(0, 500));
      throw new Error("invalid_structure_json");
    }

    const validated = validateStructure(parsed);
    structures.push(validated);
  }

  const merged = mergeStructures(structures);
  return assignIds(merged);
}
