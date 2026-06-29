
/**
 * MOCK BACKEND & DATABASE
 * Simulates a server and database using LocalStorage
 */
class MockAPI {
    constructor() {
        this.STORAGE_KEY = 'social_app_db_v1';
        this.db = this.loadDB();
        this.seedData();
    }

    loadDB() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        return data ? JSON.parse(data) : { users: [], posts: [], follows: [], comments: [] };
    }

    saveDB() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.db));
    }

    seedData() {
        if (this.db.users.length === 0) {
            // Seed Users
            const users = [
                { id: 1, username: 'demo', fullname: 'Demo User', avatar: '' },
                { id: 2, username: 'BPC', fullname: 'BPC', avatar: '' },
                { id: 3, username: 'AK', fullname: 'AK', avatar: '' },
                { id: 4, username: 'SC', fullname: 'SC', avatar: '' }
            ];
            const posts = [
                { id: 101, userId: 2, content: 'Hello world! This is my first post on this amazing platform.', timestamp: Date.now() - 10000000, likes: [1] },
                { id: 102, userId: 3, content: 'Just finished a great coding session. #coding #webdev', timestamp: Date.now() - 5000000, likes: [] },
                { id: 103, userId: 4, content: 'Anyone up for coffee later?', timestamp: Date.now() - 200000, likes: [1, 2] }
            ];
            const follows = [{ follower: 1, followee: 2 }];
            const comments = [
                { id: 1, postId: 101, userId: 1, content: 'Welcome Alice!' }
            ];

            this.db.users = users;
            this.db.posts = posts;
            this.db.follows = follows;
            this.db.comments = comments;
            this.saveDB();
        }
    }

    // --- User Methods ---
    getUser(username) {
        return this.db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    }

    createUser(username, fullname) {
        if (this.getUser(username)) throw new Error("Username taken");
        const newUser = {
            id: Date.now(),
            username,
            fullname,
            avatar: `https://picsum.photos/seed/${username}/200/200`
        };
        this.db.users.push(newUser);
        this.saveDB();
        return newUser;
    }

    // --- Post Methods ---
    getPosts(feedMode, userId) {
        let posts = this.db.posts.sort((a, b) => b.timestamp - a.timestamp);
        if (feedMode === 'profile') {
            return posts.filter(p => p.userId === userId);
        }
        // For feed, get posts from user + followed users
        if (feedMode === 'home' && userId) {
            const following = this.db.follows.filter(f => f.follower === userId).map(f => f.followee);
            return posts.filter(p => p.userId === userId || following.includes(p.userId));
        }
        return posts;
    }

    createPost(userId, content) {
        const newPost = {
            id: Date.now(),
            userId,
            content,
            timestamp: Date.now(),
            likes: []
        };
        this.db.posts.push(newPost);
        this.saveDB();
        return newPost;
    }

    // --- Interaction Methods ---
    toggleLike(postId, userId) {
        const post = this.db.posts.find(p => p.id === postId);
        if (!post) return;

        const index = post.likes.indexOf(userId);
        if (index === -1) {
            post.likes.push(userId);
        } else {
            post.likes.splice(index, 1);
        }
        this.saveDB();
        return post.likes.length;
    }

    toggleFollow(currentUserId, targetUserId) {
        if (currentUserId === targetUserId) return;

        const index = this.db.follows.findIndex(f => f.follower === currentUserId && f.followee === targetUserId);
        let isFollowing = true;

        if (index === -1) {
            this.db.follows.push({ follower: currentUserId, followee: targetUserId });
            isFollowing = false; // Just followed
        } else {
            this.db.follows.splice(index, 1);
            isFollowing = true; // Just unfollowed
        }
        this.saveDB();
        return !isFollowing; // Returns true if NOW following
    }

    isFollowing(currentUserId, targetUserId) {
        return this.db.follows.some(f => f.follower === currentUserId && f.followee === targetUserId);
    }

    addComment(postId, userId, content) {
        const comment = {
            id: Date.now(),
            postId,
            userId,
            content
        };
        this.db.comments.push(comment);
        this.saveDB();
        return comment;
    }

    getComments(postId) {
        return this.db.comments.filter(c => c.postId === postId).sort((a, b) => b.id - a.id);
    }

    getFollowSuggestions(currentUserId) {
        // Return users not followed by current user
        const following = this.db.follows.filter(f => f.follower === currentUserId).map(f => f.followee);
        return this.db.users.filter(u => u.id !== currentUserId && !following.includes(u.id));
    }
}

/**
 * FRONTEND CONTROLLER
 */
const api = new MockAPI();

const app = {
    currentUser: null,
    currentView: 'home',

    init: () => {
        const savedUser = localStorage.getItem('social_app_session');
        if (savedUser) {
            app.currentUser = JSON.parse(savedUser);
            app.showApp();
        } else {
            app.showAuth();
        }
    },

    // --- Auth Logic ---
    toggleAuth: (view) => {
        document.getElementById('login-form').classList.toggle('hidden', view !== 'login');
        document.getElementById('register-form').classList.toggle('hidden', view !== 'register');
    },

    login: () => {
        const username = document.getElementById('login-username').value.trim();
        if (!username) return app.toast('Please enter a username');

        const user = api.getUser(username);
        if (user) {
            app.currentUser = user;
            localStorage.setItem('social_app_session', JSON.stringify(user));
            app.showApp();
        } else {
            app.toast('User not found. Try registering.');
        }
    },

    register: () => {
        const username = document.getElementById('reg-username').value.trim();
        const fullname = document.getElementById('reg-fullname').value.trim();

        if (!username || !fullname) return app.toast('Please fill all fields');

        try {
            const user = api.createUser(username, fullname);
            app.currentUser = user;
            localStorage.setItem('social_app_session', JSON.stringify(user));
            app.showApp();
            app.toast('Account created! Welcome.');
        } catch (e) {
            app.toast(e.message);
        }
    },

    logout: () => {
        app.currentUser = null;
        localStorage.removeItem('social_app_session');
        window.location.reload();
    },

    // --- Navigation ---
    showAuth: () => {
        document.getElementById('auth-view').classList.remove('hidden');
        document.getElementById('app-view').classList.add('hidden');
    },

    showApp: () => {
        document.getElementById('auth-view').classList.add('hidden');
        document.getElementById('app-view').classList.remove('hidden');
        app.navigate('home');
    },

    navigate: (view, param = null) => {
        app.currentView = view;
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

        if (view === 'home') {
            document.querySelectorAll('.nav-item')[0].classList.add('active');
            app.renderFeed('home');
        } else if (view === 'profile') {
            document.querySelectorAll('.nav-item')[1].classList.add('active');
            app.renderProfile(param);
        }
    },

    // --- Rendering ---
    renderFeed: (mode) => {
        const container = document.getElementById('main-container');
        const posts = api.getPosts(mode, app.currentUser.id);

        let html = '';

        if (mode === 'home') {
            html += `
                        <div class="feed-header" onclick="window.scrollTo({top:0, behavior:'smooth'})">Home</div>
                        <div class="create-post">
                            <img src="${app.currentUser.avatar}" class="avatar avatar-md">
                            <div class="post-input-area">
                                <textarea id="new-post-content" class="post-textarea" placeholder="What's happening?"></textarea>
                                <div class="post-actions">
                                    <div class="action-icons">
                                        <svg viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
                                        <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>
                                    </div>
                                    <button class="btn btn-primary" onclick="app.createPost()">Post</button>
                                </div>
                            </div>
                        </div>
                    `;
        }

        posts.forEach(post => {
            const author = api.db.users.find(u => u.id === post.userId);
            const isLiked = post.likes.includes(app.currentUser.id);
            html += app.createPostHTML(post, author, isLiked);
        });

        container.innerHTML = html;
        if (mode === 'home') app.renderSuggestions();
    },

    renderProfile: (userId) => {
        const user = api.db.users.find(u => u.id === userId);
        if (!user) return;

        const isMe = user.id === app.currentUser.id;
        const isFollowing = api.isFollowing(app.currentUser.id, user.id);

        const posts = api.getPosts('profile', user.id);
        const followerCount = api.db.follows.filter(f => f.followee === user.id).length;
        const followingCount = api.db.follows.filter(f => f.follower === user.id).length;

        let html = `
                    <div class="feed-header">
                        <span onclick="app.navigate('home')" style="cursor:pointer">← Back</span>
                    </div>
                    <div class="profile-header">
                        <div class="profile-top">
                            <img src="${user.avatar}" class="avatar avatar-xl">
                            ${!isMe ? `
                                <button class="btn ${isFollowing ? 'btn-ghost' : 'btn-primary'}" 
                                        style="padding: 6px 16px; border: 1px solid var(--border)"
                                        onclick="app.toggleFollow(${user.id})">
                                    ${isFollowing ? 'Following' : 'Follow'}
                                </button>
                            ` : ''}
                        </div>
                        <h2 style="font-size: 1.5rem; margin-bottom: 5px;">${user.fullname}</h2>
                        <div style="color: var(--text-muted); margin-bottom: 15px;">@${user.username}</div>
                        <div class="profile-stats">
                            <span><span class="stat-val">${followingCount}</span> Following</span>
                            <span><span class="stat-val">${followerCount}</span> Followers</span>
                        </div>
                    </div>
                `;

        posts.forEach(post => {
            html += app.createPostHTML(post, user, post.likes.includes(app.currentUser.id));
        });

        document.getElementById('main-container').innerHTML = html;
    },

    renderSuggestions: () => {
        const suggestions = api.getFollowSuggestions(app.currentUser.id);
        const container = document.getElementById('suggestions-list');
        if (!container) return;

        if (suggestions.length === 0) {
            container.innerHTML = '<div style="color:var(--text-muted); font-size:0.9rem">No new suggestions.</div>';
            return;
        }

        container.innerHTML = suggestions.map(u => `
                    <div class="suggestion-item">
                        <div class="suggestion-info">
                            <img src="${u.avatar}" class="avatar avatar-md">
                            <div class="suggestion-text">
                                <div>${u.fullname}</div>
                                <div>@${u.username}</div>
                            </div>
                        </div>
                        <button class="btn btn-primary" style="padding: 6px 12px; font-size: 0.8rem;" onclick="app.toggleFollow(${u.id}, this)">Follow</button>
                    </div>
                `).join('');
    },

    createPostHTML: (post, author, isLiked) => {
        const date = new Date(post.timestamp).toLocaleDateString();
        return `
                    <div class="post">
                        <div class="post-header">
                            <img src="${author.avatar}" class="avatar avatar-md">
                            <div class="user-meta">
                                <span class="username" onclick="app.navigate('profile', ${author.id})">${author.fullname}</span>
                                <span class="handle">@${author.username}</span>
                                <span class="timestamp">· ${date}</span>
                            </div>
                        </div>
                        <div class="post-content">${post.content}</div>
                        <div class="post-stats">
                            <div class="stat-item" onclick="app.toggleComments(${post.id})">
                                <svg viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>
                                <span>${api.getComments(post.id).length}</span>
                            </div>
                            <div class="stat-item ${isLiked ? 'liked' : 'like'}" onclick="app.handleLike(${post.id})">
                                <svg viewBox="0 0 24 24"><path d="${isLiked ? 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z' : 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z'}"/></svg>
                                <span id="like-count-${post.id}">${post.likes.length}</span>
                            </div>
                            <div class="stat-item">
                                <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                            </div>
                        </div>
                        <div class="comments-section" id="comments-${post.id}">
                            <div id="comments-list-${post.id}">
                                ${api.getComments(post.id).map(c => {
            const cUser = api.db.users.find(u => u.id === c.userId);
            return `
                                        <div class="comment">
                                            <img src="${cUser.avatar}" class="avatar avatar-sm">
                                            <div class="comment-bubble">
                                                <span style="font-weight:700">@${cUser.username}</span> ${c.content}
                                            </div>
                                        </div>
                                    `;
        }).join('')}
                            </div>
                            <div class="comment-input-wrap">
                                <img src="${app.currentUser.avatar}" class="avatar avatar-sm">
                                <input type="text" class="comment-input" placeholder="Write a comment..." 
                                       onkeydown="if(event.key === 'Enter') app.postComment(${post.id}, this)">
                            </div>
                        </div>
                    </div>
                `;
    },

    // --- Actions ---
    createPost: () => {
        const content = document.getElementById('new-post-content').value.trim();
        if (!content) return;

        api.createPost(app.currentUser.id, content);
        app.toast('Post created!');
        app.renderFeed('home');
    },

    handleLike: (postId) => {
        const count = api.toggleLike(postId, app.currentUser.id);
        document.getElementById(`like-count-${postId}`).innerText = count;

        // Re-render to update icon state (simple approach)
        if (app.currentView === 'home') app.renderFeed('home');
        else app.renderProfile(app.currentUser.id);
    },

    toggleFollow: (targetId, btnElement) => {
        const nowFollowing = api.toggleFollow(app.currentUser.id, targetId);
        app.toast(nowFollowing ? 'Followed user' : 'Unfollowed user');

        // If button element passed (from sidebar), update text
        if (btnElement) {
            btnElement.innerText = nowFollowing ? 'Following' : 'Follow';
            btnElement.className = `btn ${nowFollowing ? 'btn-ghost' : 'btn-primary'}`;
        } else {
            // Full refresh
            if (app.currentView === 'home') app.renderFeed('home');
            else app.renderProfile(targetId);
        }
    },

    toggleComments: (postId) => {
        const el = document.getElementById(`comments-${postId}`);
        el.classList.toggle('open');
    },

    postComment: (postId, inputEl) => {
        const content = inputEl.value.trim();
        if (!content) return;

        api.addComment(postId, app.currentUser.id, content);
        inputEl.value = ''; // Clear input

        // Refresh comments list
        const listEl = document.getElementById(`comments-list-${postId}`);
        const cUser = app.currentUser;
        listEl.innerHTML = `
                    <div class="comment">
                        <img src="${cUser.avatar}" class="avatar avatar-sm">
                        <div class="comment-bubble">
                            <span style="font-weight:700">@${cUser.username}</span> ${content}
                        </div>
                    </div>
                ` + listEl.innerHTML;
    },

    toast: (msg) => {
        const div = document.createElement('div');
        div.className = 'toast';
        div.innerText = msg;
        document.getElementById('toast-container').appendChild(div);
        setTimeout(() => div.remove(), 3000);
    }
};

// Initialize App
app.init();
