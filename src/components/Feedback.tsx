import React, { useRef, useEffect, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MessageCircle, ThumbsUp, ThumbsDown, Check, Star, Calendar as CalendarIcon } from "lucide-react";
import { feedbackService, FeedbackSubmission } from "../services/feedbackService";

// Register GSAP plugin
gsap.registerPlugin(ScrollTrigger);

interface SectionProps {
  isActive?: boolean;
  playClickSound?: () => void;
}

const Feedback = ({ isActive = false, playClickSound }: SectionProps) => {
  const [recentFeedback, setRecentFeedback] = useState<FeedbackSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("facilities");
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [targetName, setTargetName] = useState("");
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [feedbackType, setFeedbackType] = useState<'positive' | 'negative' | 'neutral'>('positive');

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const characterRef = useRef<HTMLDivElement>(null);
  const speechBubbleRef = useRef<HTMLDivElement>(null);

  // Load recent feedback
  const loadRecentFeedback = async () => {
    try {
      setLoading(true);
      const { data, error } = await feedbackService.getRecentFeedback(6);

      if (error) {
        console.error('Error loading feedback:', error);
        return;
      }

      setRecentFeedback(data || []);
    } catch (error) {
      console.error('Error loading feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecentFeedback();
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: containerRef.current,
        start: "top 80%",
        toggleActions: "play none none reverse"
      }
    });

    if (characterRef.current) {
      timeline.fromTo(characterRef.current,
        { x: -100, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.8, ease: "back.out(1.7)" }
      );
    }

    if (speechBubbleRef.current) {
      timeline.fromTo(speechBubbleRef.current,
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)" },
        "-=0.3"
      );
    }

    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  // Format date for input
  const formatDateForInput = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!targetName.trim() || !content.trim() || rating === 0) {
      alert('Please fill in all required fields and provide a rating.');
      return;
    }

    try {
      const feedbackData = {
        category_type: activeTab as 'facilities' | 'professionals' | 'tutors',
        target_name: targetName.trim(),
        rating,
        feedback_type: feedbackType,
        content: content.trim(),
        metadata: selectedDate ? { visit_date: selectedDate.toISOString() } : {}
      };

      console.log('Submitting feedback:', feedbackData);

      // Reset form
      setTargetName("");
      setContent("");
      setRating(0);
      setSelectedDate(undefined);
      setShowForm(false);

      alert('Feedback submitted successfully!');

      // Reload feedback
      loadRecentFeedback();

    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Error submitting feedback. Please try again.');
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full min-h-screen relative flex flex-col items-center justify-start p-4 md:p-8"
      style={{
        backgroundImage: 'url(https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?ixlib=rb-4.0.3&auto=format&fit=crop&w=2072&q=80)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-white/90 dark:bg-black/70"></div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-6xl">
        {/* Header */}
        <h2 className="text-3xl md:text-5xl font-bold mb-8 text-center">
          <span className="bg-gradient-to-r from-red-600 via-amber-400 to-red-600 text-transparent bg-clip-text">
            CLIENT FEEDBACK
          </span>
        </h2>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-8 mb-12">
          {/* Left Section */}
          <div className="flex-1 flex flex-col lg:flex-row items-center gap-8">
            {/* Character */}
            <div ref={characterRef} className="relative">
              <div className="w-32 h-32 md:w-40 md:h-40 bg-white rounded-full p-3 shadow-xl">
                <img
                  src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?ixlib=rb-1.2.1&auto=format&fit=crop&w=400&q=80"
                  alt="Patient"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <div className="absolute top-0 right-0 bg-red-600 text-white text-xs px-2 py-1 rounded-full">
                Patient A
              </div>
            </div>

            {/* Speech Bubble */}
            <div ref={speechBubbleRef} className="relative max-w-sm">
              <div className="bg-white p-4 rounded-lg shadow-lg">
                <p className="text-gray-800 text-sm">
                  "I waited for hours at Hospital Y, and the doctor barely spent 2 minutes with me. No one listened to my concerns!"
                </p>
              </div>
              <div className="absolute -bottom-2 left-6 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white"></div>
            </div>
          </div>

          {/* Right Section - Form */}
          <div ref={contentRef} className="flex-1 bg-white/50 dark:bg-black/50 p-6 rounded-lg backdrop-blur-sm">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
              Share Your Healthcare Experience
            </h3>

            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Help improve healthcare services by sharing your honest feedback.
            </p>

            {!showForm ? (
              <div className="space-y-4">
                {/* Tab Selection */}
                <div className="flex gap-2 mb-4">
                  {['facilities', 'professionals', 'tutors'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === tab
                          ? 'bg-red-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Rating Display */}
                <div className="flex gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className="text-amber-400 cursor-pointer hover:text-amber-500"
                      size={18}
                      fill="currentColor"
                      onClick={() => setRating(star)}
                    />
                  ))}
                </div>

                {/* Action Button */}
                <button
                  onClick={() => setShowForm(true)}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle size={20} />
                  Share Detailed Feedback
                </button>
              </div>
            ) : (
              /* Enhanced Form with Date Picker */
              <form className="space-y-4" onSubmit={handleSubmit}>
                {/* Category Selection */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    Category *
                  </label>
                  <div className="flex gap-2 mb-2">
                    {['facilities', 'professionals', 'tutors'].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                          activeTab === tab
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name Field */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    {activeTab === 'facilities' ? 'Hospital/Facility Name' :
                     activeTab === 'professionals' ? 'Professional Name' :
                     'Tutor Name'} *
                  </label>
                  <input
                    type="text"
                    value={targetName}
                    onChange={(e) => setTargetName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Enter name..."
                    required
                  />
                </div>

                {/* DATE PICKER */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    <CalendarIcon className="inline w-4 h-4 mr-1" />
                    Date of Visit
                  </label>
                  <input
                    type="date"
                    value={selectedDate ? formatDateForInput(selectedDate) : ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        setSelectedDate(new Date(e.target.value));
                      } else {
                        setSelectedDate(undefined);
                      }
                    }}
                    max={formatDateForInput(new Date())} // Can't select future dates
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  />
                </div>

                {/* Rating */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    Rating * ({rating}/5)
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`cursor-pointer transition-colors ${
                          star <= rating ? "text-amber-400" : "text-gray-300"
                        }`}
                        size={20}
                        fill="currentColor"
                        onClick={() => setRating(star)}
                      />
                    ))}
                  </div>
                </div>

                {/* Feedback Type */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    Feedback Type *
                  </label>
                  <div className="flex gap-2">
                    {['positive', 'neutral', 'negative'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFeedbackType(type as 'positive' | 'negative' | 'neutral')}
                        className={`px-3 py-1 rounded text-sm capitalize transition-colors ${
                          feedbackType === type
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Experience Field */}
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                    Your Experience *
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Share your detailed experience..."
                    required
                  />
                </div>

                {/* Form Actions */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg transition-colors"
                  >
                    Submit Feedback
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Recent Feedback Section */}
        <div>
          <h3 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white flex items-center gap-2">
            <MessageCircle size={24} />
            Recent Community Feedback
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {loading ? (
              // Loading state
              [1, 2].map((i) => (
                <div key={i} className="bg-white/70 p-6 rounded-lg shadow-lg animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-3"></div>
                  <div className="h-16 bg-gray-200 rounded mb-3"></div>
                  <div className="h-4 bg-gray-200 rounded"></div>
                </div>
              ))
            ) : recentFeedback.length > 0 ? (
              recentFeedback.slice(0, 2).map((feedback) => (
                <div key={feedback.id} className="bg-white/70 p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow">
                  <div className="flex justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white font-semibold">
                        {feedback.is_anonymous ? '?' : (feedback.profiles?.full_name?.[0] || 'U')}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{feedback.target_name}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(feedback.created_at || '').toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    {feedback.is_verified && (
                      <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-xs">
                        Verified
                      </span>
                    )}
                  </div>

                  <p className="text-gray-600 mb-3 line-clamp-3">{feedback.content}</p>

                  <div className="flex justify-between items-center">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={star <= (feedback.rating || 0) ? "text-amber-400" : "text-gray-300"}
                          size={16}
                          fill="currentColor"
                        />
                      ))}
                    </div>
                    <button className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1">
                      <MessageCircle size={14} />
                      Discuss
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 text-center py-8 text-gray-500">
                <div className="mb-4 text-4xl">📝</div>
                <p>No feedback available yet. Be the first to share your experience!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Feedback;
