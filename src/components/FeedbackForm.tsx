import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Star, ThumbsUp, ThumbsDown } from 'lucide-react'
import { toast } from 'sonner'
import { feedbackService, FeedbackSubmission } from '../services/feedbackService'
import { useAuth } from '../contexts/AuthContext'

interface FeedbackFormProps {
  onSubmitSuccess?: () => void
}

export const FeedbackForm: React.FC<FeedbackFormProps> = ({ onSubmitSuccess }) => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    category_type: 'facilities' as 'facilities' | 'professionals' | 'tutors',
    target_name: '',
    rating: 0,
    feedback_type: 'positive' as 'positive' | 'negative' | 'neutral',
    title: '',
    content: '',
    is_anonymous: false
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      toast.error('Please sign in to submit feedback')
      return
    }

    if (formData.rating === 0) {
      toast.error('Please select a rating')
      return
    }

    if (!formData.content.trim()) {
      toast.error('Please provide feedback content')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await feedbackService.submitFeedback({
        ...formData,
        user_id: user.id
      })

      if (error) {
        toast.error('Failed to submit feedback')
        console.error(error)
        return
      }

      toast.success('Feedback submitted successfully! It will be reviewed before being published.')

      // Reset form
      setFormData({
        category_type: 'facilities',
        target_name: '',
        rating: 0,
        feedback_type: 'positive',
        title: '',
        content: '',
        is_anonymous: false
      })

      onSubmitSuccess?.()
    } catch (error) {
      toast.error('An unexpected error occurred')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Share Your Healthcare Experience</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Category Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">Category</label>
            <select
              value={formData.category_type}
              onChange={(e) => setFormData({...formData, category_type: e.target.value as any})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="facilities">Hospital/Facility</option>
              <option value="professionals">Healthcare Professional</option>
              <option value="tutors">Medical Tutor/Adviser</option>
            </select>
          </div>

          {/* Target Name */}
          <div>
            <label className="block text-sm font-medium mb-2">
              {formData.category_type === 'facilities' ? 'Hospital/Facility Name' :
               formData.category_type === 'professionals' ? 'Professional Name' : 'Tutor Name'}
            </label>
            <Input
              value={formData.target_name}
              onChange={(e) => setFormData({...formData, target_name: e.target.value})}
              placeholder="Enter name"
              required
            />
          </div>

          {/* Rating */}
          <div>
            <label className="block text-sm font-medium mb-2">Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-6 h-6 cursor-pointer transition-colors ${
                    star <= formData.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                  }`}
                  onClick={() => setFormData({...formData, rating: star})}
                />
              ))}
            </div>
          </div>

          {/* Feedback Type */}
          <div>
            <label className="block text-sm font-medium mb-2">Feedback Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormData({...formData, feedback_type: 'positive'})}
                className={`flex items-center gap-1 px-3 py-2 rounded-md border ${
                  formData.feedback_type === 'positive'
                    ? 'bg-green-100 border-green-500 text-green-700'
                    : 'bg-gray-100 border-gray-300'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                Positive
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, feedback_type: 'negative'})}
                className={`flex items-center gap-1 px-3 py-2 rounded-md border ${
                  formData.feedback_type === 'negative'
                    ? 'bg-red-100 border-red-500 text-red-700'
                    : 'bg-gray-100 border-gray-300'
                }`}
              >
                <ThumbsDown className="w-4 h-4" />
                Negative
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium mb-2">Title (Optional)</label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              placeholder="Brief summary of your experience"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium mb-2">Your Experience</label>
            <Textarea
              value={formData.content}
              onChange={(e) => setFormData({...formData, content: e.target.value})}
              placeholder="Please share details about your experience..."
              rows={5}
              required
            />
          </div>

          {/* Anonymous Option */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="anonymous"
              checked={formData.is_anonymous}
              onChange={(e) => setFormData({...formData, is_anonymous: e.target.checked})}
              className="mr-2"
            />
            <label htmlFor="anonymous" className="text-sm">Submit anonymously</label>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700"
          >
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
