export type VideoTopic = 'Ballot Measures' | 'Voting Basics' | 'Local Elections' | 'How Government Works';
export type VideoLevel = 'Simple' | 'Detailed';
export type VoteAction = 'like' | 'dislike';

export interface VideoCaption {
  t: number; // Time in seconds
  text: string;
}

export interface VideoSource {
  label: string;
  url: string;
}

export interface VideoStats {
  likes: number;
  dislikes: number;
  commentsCount: number;
}

export interface Video {
  id: string;
  title: string;
  topic: VideoTopic;
  durationSeconds: number;
  level: VideoLevel;
  videoUrl: string;
  posterUrl: string;
  captions: VideoCaption[];
  sources: VideoSource[];
  stats: VideoStats;
}

export type PerspectiveMode = 'pro' | 'con' | 'both';
export type BothFormat = 'separate' | 'same_video';

export interface UserSettings {
  // Existing preserved
  level: VideoLevel;
  showSocialScore: boolean;
  enableComments: boolean;

  // New Election Settings
  areaId: string;
  electionId: string;
  selectedCandidateIds: string[];
  selectedBallotIds: string[];
  selectedIssueTags: string[]; // Maps to VideoTopic
  perspective: PerspectiveMode;
  bothFormat: BothFormat;
  includeEvidence: boolean;
}

export interface SettingsMeta {
  areas: { id: string; label: string }[];
  elections: { id: string; label: string; areaId: string }[];
  candidates: { id: string; name: string; party?: string; electionId: string }[];
  ballots: { id: string; title: string; electionId: string }[];
  issues: { id: string; label: string }[];
}

export interface FeedQuery {
  cursor?: number;
  limit?: number;
}

export interface FeedResponse {
  items: Video[];
  nextCursor: number | null;
}

export interface VoteResponse {
  success: boolean;
  alreadyVoted: boolean;
  newStats: VideoStats;
}

export interface Comment {
  id: string;
  videoId: string;
  sessionId: string;
  displayName: string;
  text: string;
  createdAt: number;
}

export interface CommentListResponse {
  items: Comment[];
}

export interface AnalyticsResponse {
  totalSwipes: number;
  likeRate: number;
  mostLikedTopic: string;
  topVideos: {
    title: string;
    ratio: number;
  }[];
  topicDistribution: { name: string; value: number }[];
}