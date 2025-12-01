import { Hash, Sparkles } from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import Markdown from 'react-markdown'
import axios from 'axios'
import { useAuth } from '@clerk/clerk-react'

const baseURL = import.meta.env.VITE_BASE_URL || 'http://localhost:3000'

const BlogTitles = () => {

  const blogCategories = [
    'General',
    'Technology',
    'Business',
    'Health',
    'Lifestyle',
    'Education',
    'Travel',
    'Food'
  ]

  const [selectedCategory, setSelectedCategory] = useState('General')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')
  const { getToken } = useAuth()

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (!input.trim()) {
      toast.error("Please enter a keyword")
      return
    }

    try {
      setLoading(true)

      const prompt = `Generate a blog title for the keyword "${input}" in the category "${selectedCategory}"`

      const token = await getToken()

      const { data } = await axios.post(
        `${baseURL}/api/ai/generate-blog-title`,
        { prompt },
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
          <Sparkles className='w-6 text-[#8E37EB]' />
          <h1 className='text-xl font-semibold'>AI Title Generator</h1>
        </div>

        <p className='mt-6 text-sm font-medium'>Keyword</p>
        <input
          type='text'
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300'
          placeholder='The future of artificial intelligence...'
          required
        />

        <p className='mt-4 text-sm font-medium'>Category</p>
        <div className='mt-4 flex gap-3 flex-wrap'>
          {blogCategories.map((item) => (
            <span
              key={item}
              onClick={() => setSelectedCategory(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer
                ${selectedCategory === item
                  ? 'bg-purple-50 text-purple-700 border-purple-400' 
                  : 'text-gray-600 border-gray-300 hover:bg-gray-100'}
              `}
            >
              {item}
            </span>
          ))}
        </div>

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#C341F6] to-[#8E37EB] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer'
        >
          {loading ? (
            <span className='w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin'></span>
          ) : (
            <Hash className='w-5'/>
          )}
          Generate Title
        </button>

      </form>

      {/* RESULT BOX */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center gap-3 mb-4'>
          <Hash className='w-5 h-5 text-[#8E37EB]' />
          <h1 className='text-xl font-semibold'>Generated Titles</h1>
        </div>

        {!content ? (
          <div className='flex-1 flex flex-col justify-center items-center text-gray-400'>
            <Hash className='w-9 h-9' />
            <p className='text-sm text-center'>
              Enter a topic and click "Generate Title" to get started
            </p>
          </div>
        ) : (
          <div className='mt-3 h-full overflow-y-scroll text-sm text-slate-600'>
            <div className='reset-tw'>
              <Markdown>{content}</Markdown>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default BlogTitles
