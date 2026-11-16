import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthPage } from './pages/AuthPage'
import { ParentHomePage } from './pages/ParentHomePage'
import { CreateChildProfilePage } from './pages/CreateChildProfilePage'
import { ChildEnvironmentPage } from './pages/ChildEnvironmentPage'
import { InitialMoodPage } from './pages/InitialMoodPage'
import { StorySelectionPage } from './pages/StorySelectionPage'
import { StoryPlayerPage } from './pages/StoryPlayerPage'
import { StoryResponsePage } from './pages/StoryResponsePage'
import { FinalMoodPage } from './pages/FinalMoodPage'
import { ParentSessionSummaryPage } from './pages/ParentSessionSummaryPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { ParentSessionChatPage } from './pages/ParentSessionChatPage'
import { ParentGeneralChatPage } from './pages/ParentGeneralChatPage'
import { MixedColorsStoryPage } from './pages/MixedColorsStoryPage'
import { FriendshipKiteStoryPage } from './pages/FriendshipKiteStoryPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AuthPage />} />
        <Route path="/parent" element={<ParentHomePage />} />
        <Route path="/parent/children/new" element={<CreateChildProfilePage />} />
        <Route path="/parent/sessions/:sessionId" element={<ParentSessionSummaryPage />} />
        <Route path="/parent/sessions/:sessionId/chat" element={<ParentSessionChatPage />} />
        <Route path="/parent/advisor" element={<ParentGeneralChatPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/child/:childId" element={<ChildEnvironmentPage />} />
        <Route path="/child/:childId/mood" element={<InitialMoodPage />} />
        <Route path="/child/:childId/stories" element={<StorySelectionPage />} />
        <Route path="/child/:childId/story/fear-of-darkness" element={<StoryPlayerPage />} />
        <Route path="/child/:childId/story/mixed-colors" element={<MixedColorsStoryPage />} />
        <Route path="/child/:childId/story/friendship-kite" element={<FriendshipKiteStoryPage />} />
        <Route path="/child/:childId/story/:storyId/response" element={<StoryResponsePage />} />
        <Route path="/child/:childId/story/:storyId/final-mood" element={<FinalMoodPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
