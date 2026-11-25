import { useEffect, useRef, useState } from "react";
import {
  uploadSyllabus,
  getContext,
  getSubjects,
  createSubject,
  renameSubject,
  deleteSubject,
  assignFileToSubject,
  extractSyllabus,
} from "../api";

export default function Syllabus() {
  const [subjects, setSubjects] = useState([]);
  const [files, setFiles] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [extraction, setExtraction] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const refresh = async () => {
    try {
      const subjectData = await getSubjects();
      setSubjects(subjectData.subjects || []);
      const context = await getContext();
      setFiles(context.syllabuses || []);
      if (context.syllabus?.structure) setExtraction(context.syllabus.structure);
    } catch (error) {
      setStatus(error.message);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleCreateSubject = async () => {
    if (!newSubject.trim()) return;
    await createSubject(newSubject.trim());
    setNewSubject("");
    await refresh();
  };

  const handleRename = async (id) => {
    if (!renameValue.trim()) return;
    await renameSubject(id, renameValue.trim());
    setRenameValue("");
    await refresh();
  };

  const handleDelete = async (id) => {
    await deleteSubject(id);
    if (selectedSubject === id) setSelectedSubject("");
    await refresh();
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus("Uploading...");
    try {
      const result = await uploadSyllabus(file, selectedSubject || null);
      if (selectedSubject) await assignFileToSubject(selectedSubject, result.syllabusId);
      setStatus(`Uploaded ${result.title}`);
      setFile(null);
      await refresh();
    } catch (error) {
      setStatus(error.message);
    }
  };

  const handleExtract = async () => {
    setStatus("Extracting structure...");
    try {
      const result = await extractSyllabus();
      setExtraction(result.structure);
      setStatus("Extraction complete.");
      await refresh();
    } catch (error) {
      setStatus(error.message);
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) setFile(dropped);
  };

  const selectedSubjectName =
    subjects.find((subject) => subject.id === selectedSubject)?.name || "All files";

  return (
    <section>
      <div className="syllabus-header">
        <div>
          <h1 className="page-title">My Syllabus</h1>
          <p className="page-subtitle">Your subjects, organised in one place.</p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            Add Syllabus
          </button>
          <button className="btn" onClick={handleCreateSubject} disabled={!newSubject.trim()}>
            Add Subject
          </button>
        </div>
      </div>

      <div className="card">
        <div className="subject-tabs">
          <button
            className={`subject-tab ${selectedSubject === "" ? "active" : ""}`}
            onClick={() => setSelectedSubject("")}
          >
            All
          </button>
          {subjects.map((subject) => (
            <button
              key={subject.id}
              className={`subject-tab ${selectedSubject === subject.id ? "active" : ""}`}
              onClick={() => setSelectedSubject(subject.id)}
            >
              {subject.name}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input
            className="input"
            value={newSubject}
            onChange={(event) => setNewSubject(event.target.value)}
            placeholder="New subject name"
          />
          <input
            className="input"
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            placeholder="Rename selected subject"
          />
          {selectedSubject && (
            <div className="subject-actions">
              <button className="btn btn-ghost" onClick={() => handleRename(selectedSubject)}>Rename</button>
              <button className="btn btn-ghost" onClick={() => handleDelete(selectedSubject)}>Delete</button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">{selectedSubjectName}</h2>
        <div
          className="dropzone"
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          style={{ borderColor: dragActive ? "var(--accent)" : "var(--border)" }}
        >
          <p className="card-text">Drag and drop a PDF, DOCX or TXT file here.</p>
          <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.docx"
          style={{ display: "none" }}
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
        <button className="btn" onClick={() => fileInputRef.current?.click()}>
          Browse Files
        </button>
        {file && <span className="file-meta" style={{ marginLeft: "8px" }}>{file.name}</span>}
          {file && <p className="card-text" style={{ marginTop: "8px" }}>Selected: {file.name}</p>}
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <select className="select" value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)}>
            <option value="">No subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={handleUpload} disabled={!file}>
            Upload
          </button>
          <button className="btn" onClick={handleExtract}>
            Extract
          </button>
        </div>
        {status && <p className="card-text" style={{ marginTop: "12px" }}>{status}</p>}
      </div>

      <div className="card">
        <h2 className="card-title">Files</h2>
        {files.length === 0 && <p className="card-text">No files uploaded yet.</p>}
        {files.map((item) => (
          <div key={item.syllabusId} className="file-row">
            <div>
              <div>{item.title}</div>
              <div className="file-meta">
                {item.type?.toUpperCase()} · {item.pageCount} pages · {item.charCount} chars
              </div>
            </div>
            <span className="file-meta">{item.subjectId ? "Assigned" : "Unassigned"}</span>
          </div>
        ))}
      </div>

      {extraction && (
        <div className="card">
          <h2 className="card-title">Extracted structure</h2>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "13px" }}>{JSON.stringify(extraction, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
