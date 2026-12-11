try { localStorage.removeItem('gh_upload_token'); } catch { /* Storage can be disabled. */ }
window.location.replace(`${import.meta.env.BASE_URL}#teacher-tools`);
