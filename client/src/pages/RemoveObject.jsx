import React, { useState } from "react";
import { Scissors, Sparkles } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "@clerk/clerk-react";

const baseURL = import.meta.env.VITE_BASE_URL || "http://localhost:3000";

const RemoveObject = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const { getToken } = useAuth();

  const handleFileChange = (e) => {
    setSelectedImage(e.target.files[0]);
    setProcessedImage(null);
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!selectedImage) return toast.error("Please upload an image first!");
    if (!description.trim()) return toast.error("Enter an object to remove!");

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("image", selectedImage); // backend expects "image"
      formData.append("object", description);  // backend expects "prompt"

      const token = await getToken();

      const { data } = await axios.post(
        `${baseURL}/api/ai/remove-image-object`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (data.success) {
        setProcessedImage(data.content);
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch (error) {
      console.error("OBJECT REMOVE ERROR:", error);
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
        {/* Title */}
        <div className="flex items-center gap-3">
          <Sparkles className="w-6 text-[#4A7AFF]" />
          <h1 className="text-xl font-semibold">Object Removal</h1>
        </div>

        {/* Upload */}
        <p className="mt-6 text-sm font-medium">Upload image</p>

        <label className="block mt-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-700 
                       file:mr-4 file:py-2 file:px-4 
                       file:rounded-md file:border-none 
                       file:bg-gray-100 file:text-gray-700 
                       hover:file:bg-gray-200 cursor-pointer"
          />
        </label>

        {/* Description */}
        <p className="mt-6 text-sm font-medium">Describe object to remove</p>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., remove car, remove tree, remove bag"
          className="w-full border mt-2 px-3 py-2 rounded-md text-sm h-28 
                     outline-none focus:ring-1 focus:ring-[#4A7AFF]"
        ></textarea>

        {/* Submit */}
        <button
          disabled={loading}
          type="submit"
          className="w-full flex justify-center items-center gap-2 
             bg-gradient-to-r from-[#417DF6] to-[#8E37EB] text-white 
             px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer"
        >
          {loading ? (
            <span className="w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin"></span>
          ) : (
            <Scissors className="w-5" />
          )}
          Remove object
        </button>
      </form>

      {/* RIGHT SIDE RESULT */}
      <div className="w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96">
        <div className="flex items-center gap-3 mb-4">
          <Scissors className="w-5 h-5 text-[#4A7AFF]" />
          <h1 className="text-xl font-semibold">Processed Image</h1>
        </div>

        {!processedImage ? (
          <div className="flex flex-col items-center justify-center text-gray-400 h-full min-h-[22rem]">
            <Scissors className="w-9 h-9" />
            <p className="text-sm text-center">
              Upload an image and click "Remove Object" to get started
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

export default RemoveObject;
