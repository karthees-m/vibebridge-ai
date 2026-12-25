useEffect(() => {
    function onKeyDown(e) {
        if (e.altKey && e.key.toLowerCase() === "b") {
            e.preventDefault();
            setBotEnabled((v) => !v);
            return;
        }
        if (e.key === "Escape") {
            setSheetOpen(false);
            setProfileOpen(false);
            setBotHistoryOpen(false);
        }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
}, []);