import React, { useState } from 'react'
import { Sparkles, Image, Hash } from 'lucide-react'
import axios from 'axios'
import { useAuth } from '@clerk/clerk-react'
import toast from 'react-hot-toast'

const baseURL = import.meta.env.VITE_BASE_URL || 'http://localhost:3000'

const GenerateImages = () => {

  const imageStyle = [
    'Realistic', 'Ghibli style', 'Anime style', 'Cartoon style',
    'Fantasy style', '3D style', 'Portrait style'
  ]

  const [selectedStyle, setSelectedStyle] = useState('Realistic')
  const [input, setInput] = useState('')
  const [publish, setPublish] = useState(false)
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')
  
  const { getToken } = useAuth()

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    try {
      setLoading(true)

      const token = await getToken()
      if (!token) {
        toast.error("You are not authenticated")
        return
      }

      const prompt = `Generate an image of ${input} in the style ${selectedStyle}`

      const { data } = await axios.post(
        `${baseURL}/api/ai/generate-image`,
        { prompt, publish },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (data.success) {
        setContent(data.content)
      } else {
        toast.error(data.message || "Something went wrong")
      }

    } catch (error) {
      toast.error(error?.response?.data?.message || "Server Error")
    }

    setLoading(false)
  }

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>

      {/* FORM */}
      <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'>
        
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#00AD25]' />
          <h1 className='text-xl font-semibold'>AI Image Generator</h1>
        </div>

        <p className='mt-6 text-sm font-medium'>Describe Your Image</p>
        <textarea
          value={input}
          rows={4}
          onChange={(e) => setInput(e.target.value)}
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300'
          placeholder='Describe what you want to see in the image...'
          required
        />

        <p className='mt-4 text-sm font-medium'>Style</p>

        <div className='mt-4 flex gap-3 flex-wrap'>
          {imageStyle.map(item => (
            <span
              key={item}
              onClick={() => setSelectedStyle(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer
                ${selectedStyle === item
                  ? 'bg-green-50 text-green-700 border-green-400'
                  : 'text-gray-600 border-gray-300 hover:bg-gray-100'}
              `}
            >
              {item}
            </span>
          ))}
        </div>

        <div className='my-6 flex items-center gap-2'>
          <label className='relative cursor-pointer'>
            <input
              type="checkbox"
              onChange={(e) => setPublish(e.target.checked)}
              checked={publish}
              className='sr-only peer'
            />
            <div className='w-9 h-5 bg-slate-300 rounded-full peer-checked:bg-green-500 transition'></div>
            <span className='absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition peer-checked:translate-x-4'></span>
          </label>
          <p className='text-sm'>Make this image public</p>
        </div>

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#00AD25] to-[#04FF50] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer'>
          
          {loading ? (
            <span className='w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin'></span>
          ) : (
            <Image className='w-5' />
          )}

          Generate Image
        </button>
      </form>

      {/* RESULT BOX */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center gap-3 mb-4'>
          <Hash className='w-5 h-5 text-[#8E37EB]' />
          <h1 className='text-xl font-semibold'>Generated Image</h1>
        </div>

        {!content ? (
          <div className='flex-1 flex flex-col justify-center items-center text-gray-400'>
            <Hash className='w-9 h-9' />
            <p className='text-sm text-center'>
              Enter a prompt and click "Generate Image" to begin
            </p>
          </div>
        ) : (
          <div className='mt-4 h-full'>
            <img src={content} alt='image' className='w-full h-full object-cover rounded-lg' />
          </div>
        )}
      </div>

    </div>
  )
}

export default GenerateImages
