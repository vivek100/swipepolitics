import React, { useState, useEffect } from 'react';
import { Modal } from './ui';
import { AnalyticsResponse } from '../types';
import MockApi from '../services/mockApi';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({ isOpen, onClose }) => {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      const sid = MockApi.getSessionId();
      MockApi.getAnalytics(sid).then(res => {
        setData(res);
        setLoading(false);
      });
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Your Impact">
      {loading || !data ? (
        <div className="h-64 flex items-center justify-center text-zinc-500">Loading stats...</div>
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 text-center">
              <div className="text-3xl font-bold text-primary">{data.totalSwipes}</div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1">Total Swipes</div>
            </div>
            <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 text-center">
              <div className="text-3xl font-bold text-green-500">{data.likeRate}%</div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1">Like Rate</div>
            </div>
          </div>

          <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800">
             <h4 className="text-sm font-medium text-zinc-400 mb-2">Favorite Topic</h4>
             <p className="text-xl font-semibold text-white">{data.mostLikedTopic}</p>
          </div>

          {/* Chart */}
          <div className="h-48 w-full">
            <h4 className="text-xs font-medium text-zinc-500 mb-2 uppercase">Interest Distribution</h4>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topicDistribution}>
                <XAxis dataKey="name" hide />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {data.topicDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3b82f6', '#22c55e', '#ef4444', '#a855f7'][index % 4]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Videos Table */}
          <div>
            <h4 className="text-xs font-medium text-zinc-500 mb-2 uppercase">Top Rated Videos</h4>
            <div className="space-y-2">
              {data.topVideos.map((v, i) => (
                <div key={i} className="flex justify-between items-center text-sm border-b border-zinc-800 pb-2 last:border-0">
                  <span className="truncate w-2/3 text-zinc-300">{i+1}. {v.title}</span>
                  <span className="font-mono text-primary">{(v.ratio * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
