import React, { useState, useEffect } from 'react';
import { Sheet, Button, Input } from './ui';
import { Comment } from '../types';
import MockApi from '../services/mockApi';
import { Send, User } from 'lucide-react';

interface CommentsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string | null;
}

export const CommentsSheet: React.FC<CommentsSheetProps> = ({ isOpen, onClose, videoId }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && videoId) {
      loadComments();
    }
  }, [isOpen, videoId]);

  const loadComments = async () => {
    if (!videoId) return;
    setLoading(true);
    const res = await MockApi.getComments(videoId);
    setComments(res.items);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoId || !newComment.trim()) return;

    setSubmitting(true);
    const sid = MockApi.getSessionId();
    // Optimistic UI
    const tempComment: Comment = {
      id: 'temp-' + Date.now(),
      videoId,
      sessionId: sid,
      displayName: 'You',
      text: newComment,
      createdAt: Date.now()
    };
    setComments([tempComment, ...comments]);
    setNewComment('');

    await MockApi.addComment(videoId, sid, 'You', tempComment.text);
    // Refresh to get real ID
    await loadComments();
    setSubmitting(false);
  };

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Comments">
      <div className="flex flex-col h-full pb-10">
        {/* List */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
          {loading ? (
             <div className="text-center text-zinc-500 py-10">Loading comments...</div>
          ) : comments.length === 0 ? (
             <div className="text-center text-zinc-500 py-10">No comments yet. Be the first!</div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center shrink-0">
                  <User size={14} className="text-zinc-400" />
                </div>
                <div className="bg-zinc-900 p-3 rounded-r-xl rounded-bl-xl max-w-[85%]">
                  <div className="text-xs font-bold text-zinc-400 mb-1">{comment.displayName}</div>
                  <p className="text-sm text-zinc-200">{comment.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="mt-auto flex gap-2">
          <Input 
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            disabled={submitting}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={submitting || !newComment.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Sheet>
  );
};
