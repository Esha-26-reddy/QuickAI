import React, { useState } from "react";
import { Eraser, Sparkles } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "@clerk/clerk-react";

const baseURL = import.meta.env.VITE_BASE_URL || "http://localhost:3000";

const RemoveBackground = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const { getToken } = useAuth();

  const handleFileChange = (e) => {
    setSelectedImage(e.target.files[0]);
    setProcessedImage(null);
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!selectedImage) {
      toast.error("Please upload an image first!");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("image", selectedImage); // IMPORTANT

      const token = await getToken();

      const { data } = await axios.post(
        `${baseURL}/api/ai/remove-image-background`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (data.success) {
        setProcessedImage(`data:image/png;base64,${data.image}`);
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch (error) {
      console.log("ERROR:", error);
      toast.error(error?.response?.data?.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700">

      {/* LEFT SIDE FORM */}
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200"
      >
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 text-[#FF4938]" />
          <h1 className="text-xl font-semibold">Background Removal</h1>
        </div>

        {/* File Upload */}
        <p className="mt-6 text-sm font-medium">Upload image</p>

        <label className="block mt-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 
                       file:px-4 file:rounded-md file:border-none 
                       file:bg-gray-100 file:text-gray-700 
                       hover:file:bg-gray-200 cursor-pointer"
          />
        </label>

        <p className="text-xs mt-1 text-gray-500 font-light">
          Supports JPG, PNG, and other image formats
        </p>

        {/* Submit Button */}
        <button
          disabled={loading}
          type="submit"
          className="w-full flex justify-center items-center gap-2 
            bg-gradient-to-r from-[#F6AB41] to-[#FF4938] text-white 
            px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer"
        >
          {loading ? (
            <span className="w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin"></span>
          ) : (
            <Eraser className="w-5" />
          )}
          Remove background
        </button>
      </form>

      {/* RIGHT SIDE RESULT */}
      <div className="w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96">
        <div className="flex items-center gap-3 mb-4">
          <Eraser className="w-5 h-5 text-[#FF4938]" />
          <h1 className="text-xl font-semibold">Processed Image</h1>
        </div>

        {!processedImage ? (
          <div className="flex flex-col items-center justify-center text-gray-400 h-full min-h-[22rem]">
            <Eraser className="w-9 h-9" />
            <p className="text-sm text-center">
              Upload an image and click "Remove Background" to get started
            </p>
          </div>
        ) : (
          <img
            src={processedImage}
            alt="Processed"
            className="max-w-full max-h-80 object-contain rounded-md mt-3"
          />
        )}
      </div>
    </div>
  );
};

export default RemoveBackground;
