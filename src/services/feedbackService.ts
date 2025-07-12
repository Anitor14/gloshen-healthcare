import { supabase } from '../config/supabase'

export interface FeedbackSubmission {
  id?: string
  user_id?: string
  category_type: 'facilities' | 'professionals' | 'tutors'
  target_name: string
  target_id?: string
  rating: number
  feedback_type: 'positive' | 'negative' | 'neutral'
  title?: string
  content: string
  is_anonymous?: boolean
  is_verified?: boolean
  helpful_count?: number
  status?: string
  metadata?: any
  created_at?: string
  updated_at?: string
  // Joined data
  profiles?: {
    full_name?: string
    user_type?: string
  }
}

export interface FeedbackCategory {
  id: string
  name: string
  description: string
  icon: string
  is_active: boolean
}

interface FeedbackStatsData {
  category_type: 'facilities' | 'professionals' | 'tutors'
  rating: number
  feedback_type: 'positive' | 'negative' | 'neutral'
}

export class FeedbackService {
  // Submit new feedback
  async submitFeedback(feedback: Omit<FeedbackSubmission, 'id' | 'created_at' | 'updated_at'>) {
    try {
      const { data, error } = await supabase
        .from('feedback_submissions')
        .insert([{
          ...feedback,
          user_id: feedback.user_id || (await supabase.auth.getUser()).data.user?.id,
          status: 'pending'
        }])
        .select()
        .single()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error submitting feedback:', error)
      return { data: null, error }
    }
  }

  // Get recent feedback with pagination
  async getRecentFeedback(limit = 10, offset = 0) {
    try {
      const { data, error } = await supabase
        .from('feedback_submissions')
        .select(`
          *,
          profiles:user_id (
            full_name,
            user_type
          )
        `)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error fetching feedback:', error)
      return { data: null, error }
    }
  }

  // Get feedback by category
  async getFeedbackByCategory(category: string, limit = 10) {
    try {
      const { data, error } = await supabase
        .from('feedback_submissions')
        .select(`
          *,
          profiles:user_id (
            full_name,
            user_type
          )
        `)
        .eq('category_type', category)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error fetching category feedback:', error)
      return { data: null, error }
    }
  }

  // Add reaction to feedback
  async addReaction(feedbackId: string, reactionType: 'helpful' | 'not_helpful' | 'report') {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error('User not authenticated')

      const { data, error } = await supabase
        .from('feedback_reactions')
        .upsert([
          {
            feedback_id: feedbackId,
            user_id: user.user.id,
            reaction_type: reactionType
          }
        ])
        .select()

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error adding reaction:', error)
      return { data: null, error }
    }
  }

  async getCategories() {
    try {
      const { data, error } = await supabase
        .from('feedback_categories')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      console.error('Error fetching categories:', error)
      return { data: null, error }
    }
  }

  async getFeedbackStats() {
    try {
      const { data, error } = await supabase
        .from('feedback_submissions')
        .select('category_type, rating, feedback_type')
        .eq('status', 'approved')

      if (error) throw error

      const stats = {
        total: data.length,
        byCategory: {} as Record<string, number>,
        byRating: {} as Record<number, number>,
        byType: {} as Record<string, number>,
        averageRating: 0
      }

      let totalRating = 0

      data.forEach((item: FeedbackStatsData) => {
        stats.byCategory[item.category_type] = (stats.byCategory[item.category_type] || 0) + 1
        stats.byRating[item.rating] = (stats.byRating[item.rating] || 0) + 1
        stats.byType[item.feedback_type] = (stats.byType[item.feedback_type] || 0) + 1
        totalRating += item.rating
      })

      stats.averageRating = data.length > 0 ? totalRating / data.length : 0

      return { data: stats, error: null }
    } catch (error) {
      console.error('Error fetching feedback stats:', error)
      return { data: null, error }
    }
  }
}

export const feedbackService = new FeedbackService()
