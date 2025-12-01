import React, { useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import axios from "axios";
import { useAuth } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import Markdown from "react-markdown";

const baseURL = import.meta.env.VITE_BASE_URL || "http://localhost:3000";

const ReviewResume = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  const { getToken } = useAuth();

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!selectedFile) return toast.error("Please upload your resume first!");

    try {
      setLoading(true);

      const token = await getToken();
      const formData = new FormData();
      formData.append("resume", selectedFile); // backend expects req.file named `resume`

      const { data } = await axios.post(
        `${baseURL}/api/ai/resume-review`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (data.success) {
        setContent(data.content);
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch (error) {
      console.error("RESUME REVIEW ERROR:", error);
      toast.error(error?.response?.data?.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700">

      {/* LEFT SIDE - Upload Form */}
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200"
      >
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 text-[#22c55e]" />
          <h1 className="text-xl font-semibold">Resume Review</h1>
        </div>

        <p className="mt-6 text-sm font-medium">Upload Resume</p>

        <label className="block mt-2">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 
            file:px-4 file:rounded-md file:border-none 
            file:bg-gray-100 file:text-gray-700 
            hover:file:bg-gray-200 cursor-pointer"
            required
          />
        </label>

        <p className="text-xs mt-1 text-gray-500 font-light">
          Supports PDF format only.
        </p>

        <button
          type="submit"
          className="w-full flex justify-center items-center gap-2 
          bg-gradient-to-r from-[#22c55e] to-[#0ea5e9] text-white 
          px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer"
        >
          {loading ? (
            <span className="w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin"></span>
          ) : (
            <FileText className="w-5" />
          )}
          Review Resume
        </button>
      </form>

      {/* RIGHT SIDE - Analysis Results */}
      <div className="w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-5 h-5 text-[#22c55e]" />
          <h1 className="text-xl font-semibold">Analysis Results</h1>
        </div>

        {!content ? (
          <div className="flex flex-col items-center justify-center text-gray-400 h-full min-h-[22rem]">
            <FileText className="w-9 h-9" />
            <p className="text-sm text-center">
              Upload your resume and click "Review Resume" to get started
            </p>
          </div>
        ) : (
          <div className="mt-3 h-full overflow-y-scroll text-sm text-slate-600">
            <Markdown>{content}</Markdown>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewResume;
