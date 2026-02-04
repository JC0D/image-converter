import React, { useState } from "react";
import axios from "axios";
import "./App.css";

const SUPPORTED_FORMATS = ["png", "jpg", "jpeg", "webp", "bmp", "tiff", "avif"];

function App() {
  const [images, setImages] = useState([]);
  const [zipFormat, setZipFormat] = useState("png");

  const handleFiles = (files) => {
    const newFiles = [...files].filter(
      (file) =>
        file.type.startsWith("image/") &&
        !images.some(
          (img) =>
            img.file.name === file.name &&
            img.file.size === file.size &&
            img.file.type === file.type
        )
    );
    if (newFiles.length < files.length) alert("Some duplicates skipped");
    setImages([...images, ...newFiles.map((file) => ({ file, format: "png", loading: false }))]);
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const updateFormat = (index, format) => {
    setImages((prev) =>
      prev.map((img, i) => (i === index ? { ...img, format } : img))
    );
  };

  const convertSingle = async (index) => {
    const img = images[index];
    setImages((prev) => prev.map((i, idx) => (idx === index ? { ...i, loading: true } : i)));
    const formData = new FormData();
    formData.append("image", img.file);
    formData.append("format", img.format);

    try {
      const res = await axios.post("http://127.0.0.1:8000/convert-single", formData, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `converted_${img.file.name}.${img.format}`;
      a.click();
    } catch (err) {
      alert("Conversion failed");
    } finally {
      setImages((prev) => prev.map((i, idx) => (idx === index ? { ...i, loading: false } : i)));
    }
  };

  const downloadAll = async (format) => {
    const formData = new FormData();
    images.forEach((img) => formData.append("images", img.file));
    formData.append("format", format);
    try {
      const res = await axios.post("http://127.0.0.1:8000/convert-zip", formData, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "converted_images.zip";
      a.click();
    } catch (err) {
      alert("ZIP download failed");
    }
  };

  return (
  <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 px-4 py-6">
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-gray-800">
          Image Converter
        </h1>
        <p className="text-gray-500 mt-2">
          Convert images individually or download all as a ZIP
        </p>
      </header>

      {/* Upload Area */}
      <div
        className="relative border-2 border-dashed border-gray-300 rounded-2xl bg-white p-10 text-center cursor-pointer transition hover:border-blue-500 hover:bg-blue-50"
        onClick={() => document.getElementById("fileInput").click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          id="fileInput"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div className="flex flex-col items-center gap-3">
          <div className="text-blue-600 text-5xl">⬆️</div>
          <p className="text-lg font-medium text-gray-700">
            Drag & drop images here
          </p>
          <p className="text-sm text-gray-500">
            or click to browse from your device
          </p>
        </div>
      </div>

      {/* ZIP Controls */}
      {images.length > 0 && (
        <div className="sticky top-0 z-10 bg-white rounded-xl shadow-md p-4 mt-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-gray-700">
              Download all as
            </span>
            <select
              className="border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={zipFormat}
              onChange={(e) => setZipFormat(e.target.value)}
            >
              {SUPPORTED_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => downloadAll(zipFormat)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 active:scale-95 transition"
          >
            Download ZIP
          </button>
        </div>
      )}

      {/* Image List */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {images.map((img, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow hover:shadow-lg transition overflow-hidden flex flex-col"
          >
            {/* Preview */}
            <img
              src={URL.createObjectURL(img.file)}
              alt=""
              className="h-48 w-full object-cover"
            />

            {/* Content */}
            <div className="p-4 flex flex-col gap-3 flex-1">
              <p className="font-semibold text-gray-800 truncate">
                {img.file.name}
              </p>

              <select
                value={img.format}
                onChange={(e) => updateFormat(index, e.target.value)}
                disabled={img.loading}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {SUPPORTED_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f.toUpperCase()}
                  </option>
                ))}
              </select>

              <div className="mt-auto flex gap-2">
                <button
                  onClick={() => convertSingle(index)}
                  disabled={img.loading}
                  className={`flex-1 py-2 rounded-lg font-medium transition ${
                    img.loading
                      ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                      : "bg-green-600 text-white hover:bg-green-700"
                  }`}
                >
                  {img.loading ? "Converting…" : "Convert"}
                </button>

                <button
                  onClick={() => removeImage(index)}
                  className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      {images.length === 0 && (
        <p className="text-center text-gray-400 mt-10">
          No images uploaded yet
        </p>
      )}
    </div>
  </div>
);

}

export default App;
