import { 
  Video, 
  FeedQuery, 
  FeedResponse, 
  VoteResponse, 
  Comment, 
  CommentListResponse, 
  AnalyticsResponse, 
  UserSettings, 
  VideoTopic,
  SettingsMeta
} from '../types';

// --- Constants & Keys ---
const STORAGE_KEYS = {
  VIDEOS: 'swipelearn_videos',
  VOTES: 'swipelearn_votes',
  COMMENTS: 'swipelearn_comments',
  SETTINGS: 'swipelearn_settings',
  SESSION: 'swipelearn_session_id',
};

const SIMULATED_DELAY_MS = 400;

// --- Helper Functions ---
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getStorage = <T>(key: string, defaultVal: T): T => {
  const stored = localStorage.getItem(key);
  if (!stored) return defaultVal;
  try {
    return JSON.parse(stored);
  } catch (e) {
    return defaultVal;
  }
};

const setStorage = (key: string, value: any) => {
  localStorage.setItem(key, JSON.stringify(value));
};

// --- Seeder ---
const seedVideos = (): Video[] => {
  const topics: VideoTopic[] = ['Ballot Measures', 'Voting Basics', 'Local Elections', 'How Government Works'];
  const videos: Video[] = [];

  for (let i = 0; i < 12; i++) {
    const topic = topics[i % topics.length];
    videos.push({
      id: `v-${i}`,
      title: `${topic} explained: Part ${i + 1}`,
      topic: topic,
      durationSeconds: 30 + (i * 5),
      level: i % 2 === 0 ? 'Simple' : 'Detailed',
      // Using a reliable sample video URL (Blender Open Project)
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      posterUrl: `https://picsum.photos/seed/v-${i}/400/700`,
      captions: [
        { t: 0, text: `Welcome to ${topic}!` },
        { t: 3, text: "Here is what you need to know..." },
        { t: 6, text: "Swipe right if this helps!" }
      ],
      sources: [{ label: 'GovSite', url: 'https://example.com' }],
      stats: {
        likes: Math.floor(Math.random() * 100),
        dislikes: Math.floor(Math.random() * 20),
        commentsCount: Math.floor(Math.random() * 10),
      }
    });
  }
  return videos;
};

// --- API Implementation ---

const MockApi = {
  // Session Management
  getSessionId: (): string => {
    let sid = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEYS.SESSION, sid);
    }
    return sid;
  },

  // Feed
  getFeed: async (query: FeedQuery): Promise<FeedResponse> => {
    await delay(SIMULATED_DELAY_MS);
    
    // 1. Get Session Settings
    const sid = MockApi.getSessionId();
    const allSettings = getStorage<Record<string, UserSettings>>(STORAGE_KEYS.SETTINGS, {});
    const userSettings = allSettings[sid] || await MockApi.getSettings(sid);

    // 2. Get All Videos (seed if empty)
    let videos = getStorage<Video[]>(STORAGE_KEYS.VIDEOS, []);
    if (videos.length === 0) {
      videos = seedVideos();
      setStorage(STORAGE_KEYS.VIDEOS, videos);
    }

    // 3. Filter based on Settings
    const filtered = videos.filter(v => {
      // Filter by Level
      if (v.level !== userSettings.level) return false;

      // Filter by Issues (Topic)
      // If user has selected specific issue tags, only show those topics.
      // If no issues selected, show all (default behavior).
      if (userSettings.selectedIssueTags && userSettings.selectedIssueTags.length > 0) {
        if (!userSettings.selectedIssueTags.includes(v.topic)) return false;
      }
      
      // Note: For mock purposes, we aren't filtering by Candidate/Ballot IDs
      // because our seed videos are generic. In a real app, Video would have
      // candidateId or ballotId fields.

      return true;
    });

    // 4. Pagination
    const cursor = query.cursor || 0;
    const limit = query.limit || 3;
    const items = filtered.slice(cursor, cursor + limit);
    const nextCursor = (cursor + limit < filtered.length) ? cursor + limit : null;

    return { items, nextCursor };
  },

  // Voting
  vote: async (videoId: string, action: 'like' | 'dislike', sessionId: string): Promise<VoteResponse> => {
    await delay(SIMULATED_DELAY_MS / 2); // faster response for interaction

    const votes = getStorage<Record<string, { videoId: string, action: string }[]>>(STORAGE_KEYS.VOTES, {});
    const sessionVotes = votes[sessionId] || [];

    const existingVote = sessionVotes.find(v => v.videoId === videoId);
    
    let videos = getStorage<Video[]>(STORAGE_KEYS.VIDEOS, []);
    const videoIndex = videos.findIndex(v => v.id === videoId);
    
    if (videoIndex === -1) throw new Error("Video not found");

    if (existingVote) {
      // Already voted
      return { success: false, alreadyVoted: true, newStats: videos[videoIndex].stats };
    }

    // Record Vote
    sessionVotes.push({ videoId, action });
    votes[sessionId] = sessionVotes;
    setStorage(STORAGE_KEYS.VOTES, votes);

    // Update Video Stats
    if (action === 'like') videos[videoIndex].stats.likes++;
    else videos[videoIndex].stats.dislikes++;
    setStorage(STORAGE_KEYS.VIDEOS, videos);

    return { success: true, alreadyVoted: false, newStats: videos[videoIndex].stats };
  },

  // Comments
  getComments: async (videoId: string): Promise<CommentListResponse> => {
    await delay(SIMULATED_DELAY_MS);
    const comments = getStorage<Comment[]>(STORAGE_KEYS.COMMENTS, []);
    return {
      items: comments.filter(c => c.videoId === videoId).sort((a, b) => b.createdAt - a.createdAt)
    };
  },

  addComment: async (videoId: string, sessionId: string, displayName: string, text: string): Promise<Comment> => {
    await delay(SIMULATED_DELAY_MS);
    
    const newComment: Comment = {
      id: crypto.randomUUID(),
      videoId,
      sessionId,
      displayName,
      text,
      createdAt: Date.now()
    };

    const comments = getStorage<Comment[]>(STORAGE_KEYS.COMMENTS, []);
    comments.push(newComment);
    setStorage(STORAGE_KEYS.COMMENTS, comments);

    // Update video comment count
    const videos = getStorage<Video[]>(STORAGE_KEYS.VIDEOS, []);
    const vIndex = videos.findIndex(v => v.id === videoId);
    if (vIndex >= 0) {
      videos[vIndex].stats.commentsCount++;
      setStorage(STORAGE_KEYS.VIDEOS, videos);
    }

    return newComment;
  },

  // Settings
  getSettings: async (sessionId: string): Promise<UserSettings> => {
    await delay(200);
    const all = getStorage<Record<string, UserSettings>>(STORAGE_KEYS.SETTINGS, {});
    
    if (!all[sessionId]) {
      // Default settings
      all[sessionId] = {
        level: 'Simple',
        showSocialScore: true,
        enableComments: true,
        areaId: 'ca-sf',
        electionId: '2026-primary-ca',
        selectedCandidateIds: [],
        selectedBallotIds: [],
        selectedIssueTags: [], 
        perspective: 'both',
        bothFormat: 'separate',
        includeEvidence: false
      };
      setStorage(STORAGE_KEYS.SETTINGS, all);
    }
    return all[sessionId];
  },

  updateSettings: async (sessionId: string, patch: Partial<UserSettings>): Promise<UserSettings> => {
    await delay(200);
    const all = getStorage<Record<string, UserSettings>>(STORAGE_KEYS.SETTINGS, {});
    const current = all[sessionId] || await MockApi.getSettings(sessionId);
    
    const updated = { ...current, ...patch };
    all[sessionId] = updated;
    setStorage(STORAGE_KEYS.SETTINGS, all);
    return updated;
  },
  
  // New Meta Endpoint
  getSettingsMeta: async (sessionId: string): Promise<SettingsMeta> => {
    await delay(150); // fast load
    return {
      areas: [
        { id: 'ca-sf', label: 'San Francisco, CA' },
        { id: 'ny-nyc', label: 'New York City, NY' },
        { id: 'tx-austin', label: 'Austin, TX' }
      ],
      elections: [
        { id: '2026-primary-ca', label: '2026 CA Primary Election', areaId: 'ca-sf' },
        { id: '2025-special-ny', label: '2025 Special Election', areaId: 'ny-nyc' },
        { id: '2026-general-tx', label: '2026 TX General Election', areaId: 'tx-austin' }
      ],
      candidates: [
        { id: 'c1', name: 'Alice Chen', party: 'Progressive', electionId: '2026-primary-ca' },
        { id: 'c2', name: 'Bob Smith', party: 'Moderate', electionId: '2026-primary-ca' },
        { id: 'c3', name: 'Carol Danvers', party: 'Independent', electionId: '2025-special-ny' },
        { id: 'c4', name: 'David Lee', party: 'Republican', electionId: '2026-general-tx' }
      ],
      ballots: [
        { id: 'b1', title: 'Prop A: Affordable Housing Bond', electionId: '2026-primary-ca' },
        { id: 'b2', title: 'Prop B: Transit Improvements', electionId: '2026-primary-ca' },
        { id: 'b3', title: 'Measure 1: Park Funding', electionId: '2025-special-ny' }
      ],
      issues: [
        { id: 'Ballot Measures', label: 'Ballot Measures' },
        { id: 'Voting Basics', label: 'Voting Basics' },
        { id: 'Local Elections', label: 'Local Elections' },
        { id: 'How Government Works', label: 'How Government Works' }
      ]
    };
  },

  // Analytics
  getAnalytics: async (sessionId: string): Promise<AnalyticsResponse> => {
    await delay(SIMULATED_DELAY_MS);
    
    const votes = getStorage<Record<string, { videoId: string, action: string }[]>>(STORAGE_KEYS.VOTES, {});
    const userVotes = votes[sessionId] || [];
    
    const totalSwipes = userVotes.length;
    const likeCount = userVotes.filter(v => v.action === 'like').length;
    const likeRate = totalSwipes > 0 ? Math.round((likeCount / totalSwipes) * 100) : 0;

    // Determine favorite topic
    const videos = getStorage<Video[]>(STORAGE_KEYS.VIDEOS, []);
    const topicCounts: Record<string, number> = {};
    
    userVotes.forEach(v => {
      if (v.action === 'like') {
        const vid = videos.find(video => video.id === v.videoId);
        if (vid) {
          topicCounts[vid.topic] = (topicCounts[vid.topic] || 0) + 1;
        }
      }
    });

    let mostLikedTopic = 'None yet';
    let maxCount = 0;
    Object.entries(topicCounts).forEach(([topic, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostLikedTopic = topic;
      }
    });

    // Top rated videos globally (for the table)
    const topVideos = videos
      .map(v => ({
        title: v.title,
        ratio: v.stats.likes / (v.stats.likes + v.stats.dislikes + 1) // +1 to avoid div by zero
      }))
      .sort((a, b) => b.ratio - a.ratio)
      .slice(0, 3);

    // Distribution for chart
    const topicDist = Object.entries(topicCounts).map(([name, value]) => ({ name, value }));

    return {
      totalSwipes,
      likeRate,
      mostLikedTopic,
      topVideos,
      topicDistribution: topicDist.length > 0 ? topicDist : [{ name: 'No Data', value: 1 }]
    };
  }
};

export default MockApi;