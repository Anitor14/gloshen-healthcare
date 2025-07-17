import React from 'react'
import { FeedbackForm } from '../components/FeedbackForm'
import { useNavigate } from 'react-router-dom'

const FeedbackPage = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Share Your Healthcare Experience
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Your feedback helps improve healthcare services and helps others make informed decisions.
          </p>
        </div>

        <FeedbackForm
          onSubmitSuccess={() => {
            // Navigate back to dashboard or show success page
            navigate('/dashboard')
          }}
        />
      </div>
    </div>
  )
}

export default FeedbackPage
