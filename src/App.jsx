import { Routes, Route, useLocation } from "react-router-dom";
import Nav from "./components/Nav.jsx";
import Home from "./pages/Home.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import Blog from "./pages/Blog.jsx";
import Music from "./pages/Music.jsx";
import Birthday from "./pages/Birthday.jsx";
import FocusPage from "./pages/focus/FocusPage.jsx";
import PitchPage from "./pages/pitch/PitchPage.jsx";
import MusicPage from "./pages/music/MusicPage.jsx";
import StoryPage from "./pages/story/StoryPage.jsx";

export default function App() {
    const location = useLocation();
    // hiding the navbar on standalone gift pages
    const hideNav =
        ["/madre_birthday", "/mm_christmas", "/dd_christmas", "/sn_christmas", "/jn_christmas"].includes(location.pathname);
    
    return (
        <>
            {!hideNav && <Nav />}
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/music" element={<Music />} />

                
                <Route path="/madre_birthday" element={<Birthday />} />

                <Route path="/mm_christmas" element={<FocusPage />} />
                <Route path="/dd_christmas" element={<PitchPage />} />
                <Route path="/sn_christmas" element={<MusicPage />} />
                <Route path="/jn_christmas" element={<StoryPage />} />
            </Routes>
        </>
    );
}