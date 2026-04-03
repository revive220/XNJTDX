/* ============================================================
   Campus Food Safety Admin - Main JavaScript
   ============================================================ */

// ==================== API Helper ====================
const API = {
    BASE: '/api',

    getToken() {
        return localStorage.getItem('admin_token');
    },

    setToken(token) {
        localStorage.setItem('admin_token', token);
    },

    clearToken() {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
    },

    getUser() {
        try {
            return JSON.parse(localStorage.getItem('admin_user'));
        } catch { return null; }
    },

    setUser(user) {
        localStorage.setItem('admin_user', JSON.stringify(user));
    },

    async request(url, options = {}) {
        const token = this.getToken();
        const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
        const headers = { ...(options.headers || {}) };
        if (!isFormData && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }
        if (token) headers['Authorization'] = 'Bearer ' + token;

        try {
            const resp = await fetch(this.BASE + url, { ...options, headers });
            if (resp.status === 401) {
                this.clearToken();
                location.reload();
                return null;
            }
            const data = await resp.json();
            if (data.code !== undefined && data.code !== 0 && data.code !== 200) {
                Toast.error(data.msg || data.message || '请求失败');
                return { __failed: true };
            }
            // 返回data.data，如果为null/undefined则返回空对象标识成功
            const result = data.data !== undefined ? data.data : data;
            return result !== null && result !== undefined ? result : { __success: true };
        } catch (e) {
            Toast.error('网络请求失败: ' + e.message);
            return { __failed: true };
        }
    },

    get(url) {
        return this.request(url);
    },

    post(url, body) {
        return this.request(url, { method: 'POST', body: JSON.stringify(body) });
    },

    put(url, body) {
        return this.request(url, { method: 'PUT', body: JSON.stringify(body) });
    },

    del(url) {
        return this.request(url, { method: 'DELETE' });
    },

    delete(url) {
        return this.del(url);
    },

    upload(file, fieldName = 'file') {
        const formData = new FormData();
        formData.append(fieldName, file);
        return this.request('/file/upload', { method: 'POST', body: formData });
    }
};

// ==================== Toast ====================
const Toast = {
    show(msg, type = 'success', duration = 3000) {
        const container = document.getElementById('toastContainer');
        const el = document.createElement('div');
        el.className = 'toast ' + type;
        el.textContent = msg;
        container.appendChild(el);
        setTimeout(() => el.remove(), duration);
    },
    success(msg) { this.show(msg, 'success'); },
    error(msg) { this.show(msg, 'error', 4000); },
    warning(msg) { this.show(msg, 'warning'); }
};

// ==================== Utility ====================
function formatDate(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function formatDateShort(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isSuperAdmin(user) {
    return !!(user && (user.superAdmin || (user.role === 'ADMIN' && (user.id === 1 || String(user.username || '').toLowerCase() === 'admin'))));
}

function getUserRoleHtml(user) {
    if (!user) return '-';
    if (isSuperAdmin(user)) return '<span class="badge badge-gold">超级管理员</span>';
    const roleMap = {
        ADMIN: '<span class="badge badge-blue">管理员</span>',
        STAFF: '<span class="badge badge-green">工作人员</span>',
        DINER: '<span class="badge badge-gray">就餐者</span>'
    };
    return roleMap[user.role] || escapeHtml(user.role || '-');
}

function renderImageThumb(url, alt) {
    if (!url) return '<div class="thumb-placeholder">无图</div>';
    return '<div class="thumb-box"><img class="thumb-img" src="' + escapeHtml(url) + '" alt="' + escapeHtml(alt || '图片') + '"></div>';
}

function renderLoading() {
    return '<div class="loading-spinner"><div class="spinner"></div></div>';
}

function renderPagination(current, total, pages, onPage) {
    if (pages <= 1) return '';
    let html = '<div class="pagination">';
    html += '<span class="page-info">共 ' + total + ' 条</span>';
    html += '<button class="page-btn" ' + (current <= 1 ? 'disabled' : '') + ' onclick="' + onPage + '(' + (current - 1) + ')">&#8249;</button>';
    const start = Math.max(1, current - 2);
    const end = Math.min(pages, current + 2);
    for (let i = start; i <= end; i++) {
        html += '<button class="page-btn ' + (i === current ? 'active' : '') + '" onclick="' + onPage + '(' + i + ')">' + i + '</button>';
    }
    html += '<button class="page-btn" ' + (current >= pages ? 'disabled' : '') + ' onclick="' + onPage + '(' + (current + 1) + ')">&#8250;</button>';
    html += '</div>';
    return html;
}

function showModal(title, bodyHtml, footerHtml) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modalOverlay';
    overlay.innerHTML = '<div class="modal">' +
        '<div class="modal-header"><h3>' + escapeHtml(title) + '</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>' +
        '<div class="modal-body">' + bodyHtml + '</div>' +
        (footerHtml ? '<div class="modal-footer">' + footerHtml + '</div>' : '') +
        '</div>';
    overlay.addEventListener('click', function(e) { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
}

function showLargeModal(title, bodyHtml, footerHtml) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modalOverlay';
    overlay.innerHTML = '<div class="modal modal-lg">' +
        '<div class="modal-header"><h3>' + escapeHtml(title) + '</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>' +
        '<div class="modal-body">' + bodyHtml + '</div>' +
        (footerHtml ? '<div class="modal-footer">' + footerHtml + '</div>' : '') +
        '</div>';
    overlay.addEventListener('click', function(e) { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
}

function closeModal() {
    const m = document.getElementById('modalOverlay');
    if (m) m.remove();
}

// ==================== Router ====================
const Router = {
    routes: {},
    current: null,

    register(name, handler) {
        this.routes[name] = handler;
    },

    navigate(route) {
        location.hash = '#/' + route;
    },

    init() {
        window.addEventListener('hashchange', () => this.handleRoute());
        this.handleRoute();
    },

    handleRoute() {
        let hash = location.hash.replace('#/', '') || 'dashboard';
        if (!this.routes[hash]) hash = 'dashboard';
        this.current = hash;

        // Update nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.route === hash);
        });

        // Update page title
        const activeNav = document.querySelector('.nav-item[data-route="' + hash + '"]');
        if (activeNav) {
            document.getElementById('pageTitle').textContent = activeNav.querySelector('span:last-child').textContent;
        }

        // Render
        const content = document.getElementById('mainContent');
        content.innerHTML = renderLoading();
        this.routes[hash]();
    }
};

// ==================== App ====================
const App = {
    init() {
        const token = API.getToken();
        if (!token) {
            document.getElementById('loginOverlay').classList.remove('hidden');
            document.getElementById('appContainer').classList.add('hidden');
            document.getElementById('loginUsername').focus();
            // Allow enter key login
            document.getElementById('loginPassword').addEventListener('keydown', function(e) {
                if (e.key === 'Enter') App.login();
            });
            document.getElementById('loginUsername').addEventListener('keydown', function(e) {
                if (e.key === 'Enter') document.getElementById('loginPassword').focus();
            });
        } else {
            this.showApp();
        }
    },

    async login() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value.trim();
        const errEl = document.getElementById('loginError');

        if (!username || !password) {
            errEl.textContent = '请输入用户名和密码';
            return;
        }

        errEl.textContent = '';
        document.getElementById('loginBtn').textContent = '登录中...';
        document.getElementById('loginBtn').disabled = true;

        try {
            const resp = await fetch(API.BASE + '/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await resp.json();
            if (data.code === 0 || data.code === 200) {
                const result = data.data;
                API.setToken(result.token);
                API.setUser(result.userInfo || result.user || { username });
                location.reload();
            } else {
                errEl.textContent = data.msg || data.message || '登录失败';
            }
        } catch (e) {
            errEl.textContent = '网络错误，请稍后重试';
        }
        document.getElementById('loginBtn').textContent = '登 录';
        document.getElementById('loginBtn').disabled = false;
    },

    logout() {
        API.clearToken();
        location.reload();
    },

    showApp() {
        document.getElementById('loginOverlay').classList.add('hidden');
        document.getElementById('appContainer').classList.remove('hidden');

        // Load user info
        const user = API.getUser();
        if (user) {
            document.getElementById('headerUser').textContent = user.realName || user.username || '管理员';
        }
        this.fetchUserInfo();

        // Sidebar navigation
        document.getElementById('sidebarNav').addEventListener('click', function(e) {
            const item = e.target.closest('.nav-item');
            if (item && item.dataset.route) {
                Router.navigate(item.dataset.route);
            }
        });

        // Register routes
        Router.register('dashboard', () => Dashboard.render());
        Router.register('users', () => Users.render());
        Router.register('dishes', () => Dishes.render());
        Router.register('windows', () => Windows.render());
        Router.register('samples', () => Samples.render());
        Router.register('rules', () => Rules.render());
        Router.register('feedbacks', () => Feedbacks.render());
        Router.register('logs', () => Logs.render());
        Router.register('articles', () => Articles.render());
        Router.register('mealtimes', () => MealTimes.render());
        Router.register('batches', () => Batches.render());

        Router.init();
    },

    async fetchUserInfo() {
        const user = await API.get('/auth/info');
        if (user) {
            API.setUser(user);
            document.getElementById('headerUser').textContent = user.realName || user.username || '管理员';
        }
    },

    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
    }
};

// ==================== Dashboard Module ====================
const Dashboard = {
    async render() {
        const content = document.getElementById('mainContent');
        content.innerHTML =
            '<div class="stats-grid">' +
                '<div class="stat-card green"><div class="stat-icon">&#9874;</div><div class="stat-title">今日留样数</div><div class="stat-value" id="statTodayCount">--</div></div>' +
                '<div class="stat-card blue"><div class="stat-icon">&#9733;</div><div class="stat-title">留样覆盖率</div><div class="stat-value" id="statCoverageRate">--</div></div>' +
                '<div class="stat-card orange"><div class="stat-icon">&#9888;</div><div class="stat-title">到期预警</div><div class="stat-value" id="statExpiringCount">--</div></div>' +
                '<div class="stat-card red"><div class="stat-icon">&#10006;</div><div class="stat-title">异常留样</div><div class="stat-value" id="statAbnormalCount">--</div></div>' +
                '<div class="stat-card purple"><div class="stat-icon">&#9993;</div><div class="stat-title">待处理反馈</div><div class="stat-value" id="statFeedbacks">--</div></div>' +
                '<div class="stat-card blue"><div class="stat-icon">&#9787;</div><div class="stat-title">用户总数</div><div class="stat-value" id="statUsers">--</div></div>' +
            '</div>' +
            '<div class="chart-container"><div class="chart-title">近7日留样趋势</div><div id="chartByDate">' + renderLoading() + '</div></div>' +
            '<div class="charts-row">' +
                '<div class="chart-container"><div class="chart-title">各窗口留样统计</div><div id="chartByWindow">' + renderLoading() + '</div></div>' +
                '<div class="chart-container"><div class="chart-title">菜品分类分布</div><div id="chartByCategory">' + renderLoading() + '</div></div>' +
            '</div>' +
            '<div class="panel"><div class="panel-header"><span class="panel-title">最近留样记录</span></div>' +
            '<div id="recentSamples">' + renderLoading() + '</div></div>';

        this.loadData();
    },

    async loadData() {
        // Fetch stats, feedbacks, users, and recent samples in parallel
        const [stats, feedbacks, users, recentData] = await Promise.all([
            API.get('/sample/statistics'),
            API.get('/feedback/list?pageNum=1&pageSize=1&status=PENDING'),
            API.get('/user/list?pageNum=1&pageSize=1'),
            API.get('/sample/list?pageNum=1&pageSize=5')
        ]);

        const el = id => document.getElementById(id);

        // Populate stat cards
        if (stats) {
            el('statTodayCount').textContent = stats.todayCount || 0;
            const rate = stats.coverageRate != null ? stats.coverageRate : 0;
            el('statCoverageRate').textContent = rate + '%';
            el('statExpiringCount').textContent = stats.expiringCount || 0;
            el('statAbnormalCount').textContent = stats.abnormalCount || 0;
        }
        if (feedbacks) el('statFeedbacks').textContent = feedbacks.total || 0;
        if (users) el('statUsers').textContent = users.total || 0;

        // Render charts
        if (stats) {
            this.renderBarChart('chartByDate', stats.countByDate || [], 'date', 'count', 'green');
            this.renderBarChart('chartByWindow', stats.countByWindow || [], 'windowName', 'count', 'blue');
            this.renderBarChart('chartByCategory', stats.countByCategory || [], 'category', 'count', 'orange');
        }

        // Recent samples table
        const recentEl = document.getElementById('recentSamples');
        if (recentData && recentData.records && recentData.records.length > 0) {
            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
                '<th>留样编号</th><th>菜品名称</th><th>留样日期</th><th>状态</th></tr></thead><tbody>';
            recentData.records.forEach(r => {
                html += '<tr><td>' + escapeHtml(r.sampleNo) + '</td><td>' + escapeHtml(r.dishName) + '</td>' +
                    '<td>' + formatDate(r.sampleDate) + '</td><td>' + Samples.statusBadge(r.status) + '</td></tr>';
            });
            html += '</tbody></table></div>';
            recentEl.innerHTML = html;
        } else {
            recentEl.innerHTML = '<p class="text-center text-muted" style="padding:20px;">暂无留样记录</p>';
        }
    },

    renderBarChart(containerId, data, labelKey, valueKey, colorClass) {
        const container = document.getElementById(containerId);
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="text-center text-muted" style="padding:20px;">暂无数据</p>';
            return;
        }
        const maxVal = Math.max(...data.map(d => d[valueKey] || 0), 1);
        let html = '';
        data.forEach(item => {
            const label = escapeHtml(item[labelKey] || '-');
            const value = item[valueKey] || 0;
            const pct = Math.round((value / maxVal) * 100);
            html += '<div class="chart-bar-group">' +
                '<div class="chart-bar-label">' + label + '</div>' +
                '<div class="chart-bar-track">' +
                    '<div class="chart-bar-fill ' + colorClass + '" style="width: ' + pct + '%;"></div>' +
                    '<span class="chart-bar-value">' + value + '</span>' +
                '</div></div>';
        });
        container.innerHTML = html;
    }
};

// ==================== Users Module ====================
const Users = {
    page: 1,
    keyword: '',
    role: '',

    async render(page) {
        this.page = page || 1;
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">用户管理</span></div>' +
            '<div class="toolbar">' +
            '<input class="form-input" id="userKeyword" placeholder="搜索用户名/姓名" value="' + escapeHtml(this.keyword) + '" onkeydown="if(event.key===\'Enter\')Users.search()">' +
            '<select class="form-select" id="userRole" onchange="Users.search()">' +
            '<option value="">全部角色</option><option value="ADMIN"' + (this.role === 'ADMIN' ? ' selected' : '') + '>管理员</option>' +
            '<option value="STAFF"' + (this.role === 'STAFF' ? ' selected' : '') + '>工作人员</option>' +
            '<option value="DINER"' + (this.role === 'DINER' ? ' selected' : '') + '>就餐者</option></select>' +
            '<button class="btn btn-default" onclick="Users.search()">搜索</button>' +
            '<div class="toolbar-right"><button class="btn btn-primary" onclick="Users.showAdd()">+ 新增用户</button></div>' +
            '</div><div id="userTable">' + renderLoading() + '</div></div>';

        this.loadData();
    },

    async loadData() {
        let url = '/user/list?pageNum=' + this.page + '&pageSize=10';
        if (this.keyword) url += '&keyword=' + encodeURIComponent(this.keyword);
        if (this.role) url += '&role=' + this.role;
        const data = await API.get(url);
        const container = document.getElementById('userTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>用户名</th><th>姓名</th><th>手机</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(u => {
            const roleMap = { ADMIN: '管理员', STAFF: '工作人员', DINER: '就餐者' };
            html += '<tr><td>' + u.id + '</td><td>' + escapeHtml(u.username) + '</td><td>' + escapeHtml(u.realName || '-') + '</td>' +
                '<td>' + escapeHtml(u.phone || '-') + '</td><td>' + (roleMap[u.role] || u.role) + '</td>' +
                '<td>' + (u.status === 1 ? '<span class="badge badge-green">正常</span>' : '<span class="badge badge-gray">禁用</span>') + '</td>' +
                '<td><button class="btn-link" onclick="Users.showEdit(' + u.id + ')">编辑</button>' +
                '<button class="btn-link ' + (u.status === 1 ? 'danger' : '') + '" onclick="Users.toggleStatus(' + u.id + ')">' + (u.status === 1 ? '禁用' : '启用') + '</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Users.goPage');
        container.innerHTML = html;
    },

    search() {
        this.keyword = document.getElementById('userKeyword').value.trim();
        this.role = document.getElementById('userRole').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Users.save()">保存</button>';
        showModal('新增用户', body, footer);
    },

    async showEdit(id) {
        const data = await API.get('/user/list?pageNum=1&pageSize=1&keyword=');
        // We need to find by id. The list API doesn't support id query, so we search all and find.
        // Actually let's fetch the user list page and find the user from cached data.
        // Simpler: just re-fetch the list with a broad search
        const allData = await API.get('/user/list?pageNum=1&pageSize=100');
        const user = allData && allData.records ? allData.records.find(u => u.id === id) : null;
        if (!user) { Toast.error('用户不存在'); return; }

        const body = this.formHtml(user);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Users.save(' + id + ')">保存</button>';
        showModal('编辑用户', body, footer);
    },

    formHtml(user) {
        const u = user || {};
        return '<div class="form-group"><label>用户名 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fUsername" value="' + escapeHtml(u.username || '') + '" ' + (u.id ? 'readonly' : '') + '></div>' +
            '<div class="form-group"><label>密码 ' + (u.id ? '(留空不修改)' : '<span class="required">*</span>') + '</label>' +
            '<input class="form-input full" type="password" id="fPassword"></div>' +
            '<div class="form-row"><div class="form-group"><label>姓名</label>' +
            '<input class="form-input full" id="fRealName" value="' + escapeHtml(u.realName || '') + '"></div>' +
            '<div class="form-group"><label>手机</label>' +
            '<input class="form-input full" id="fPhone" value="' + escapeHtml(u.phone || '') + '"></div></div>' +
            '<div class="form-group"><label>角色</label>' +
            '<select class="form-select full" id="fRole">' +
            '<option value="ADMIN"' + (u.role === 'ADMIN' ? ' selected' : '') + '>管理员</option>' +
            '<option value="STAFF"' + (u.role === 'STAFF' ? ' selected' : '') + '>工作人员</option>' +
            '<option value="DINER"' + ((u.role === 'DINER' || !u.role) ? ' selected' : '') + '>就餐者</option></select></div>';
    },

    async save(id) {
        const username = document.getElementById('fUsername').value.trim();
        const password = document.getElementById('fPassword').value;
        const realName = document.getElementById('fRealName').value.trim();
        const phone = document.getElementById('fPhone').value.trim();
        const role = document.getElementById('fRole').value;

        if (!username) { Toast.error('请输入用户名'); return; }
        if (!id && !password) { Toast.error('请输入密码'); return; }

        const body = { username, realName, phone, role };
        if (password) body.password = password;

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/user', body);
        } else {
            result = await API.post('/user', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    },

    async toggleStatus(id) {
        const result = await API.put('/user/' + id + '/status');
        if (result && !result.__failed) {
            Toast.success('状态已更新');
            this.loadData();
        }
    }
};

// ==================== Dishes Module ====================
const Dishes = {
    page: 1,
    name: '',
    windowId: '',
    windowList: [],

    async render(page) {
        this.page = page || 1;
        const content = document.getElementById('mainContent');

        // Preload windows
        if (this.windowList.length === 0) {
            const wl = await API.get('/window/list');
            this.windowList = wl || [];
        }

        let windowOpts = '<option value="">全部窗口</option>';
        this.windowList.forEach(w => {
            windowOpts += '<option value="' + w.id + '"' + (this.windowId == w.id ? ' selected' : '') + '>' + escapeHtml(w.canteenName + '-' + w.name) + '</option>';
        });

        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">菜品管理</span></div>' +
            '<div class="toolbar">' +
            '<input class="form-input" id="dishName" placeholder="搜索菜品名" value="' + escapeHtml(this.name) + '" onkeydown="if(event.key===\'Enter\')Dishes.search()">' +
            '<select class="form-select" id="dishWindow" onchange="Dishes.search()">' + windowOpts + '</select>' +
            '<button class="btn btn-default" onclick="Dishes.search()">搜索</button>' +
            '<div class="toolbar-right"><button class="btn btn-primary" onclick="Dishes.showAdd()">+ 新增菜品</button></div>' +
            '</div><div id="dishTable">' + renderLoading() + '</div></div>';

        this.loadData();
    },

    async loadData() {
        let url = '/dish/list?pageNum=' + this.page + '&pageSize=10';
        if (this.name) url += '&name=' + encodeURIComponent(this.name);
        if (this.windowId) url += '&windowId=' + this.windowId;
        const data = await API.get(url);
        const container = document.getElementById('dishTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        const windowMap = {};
        this.windowList.forEach(w => { windowMap[w.id] = w.canteenName + '-' + w.name; });

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>菜品名称</th><th>分类</th><th>所属窗口</th><th>价格</th><th>创建时间</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(d => {
            html += '<tr><td>' + d.id + '</td><td>' + escapeHtml(d.name) + '</td><td>' + escapeHtml(d.category || '-') + '</td>' +
                '<td>' + escapeHtml(windowMap[d.windowId] || d.windowId || '-') + '</td>' +
                '<td>' + (d.price != null ? d.price + ' 元' : '-') + '</td>' +
                '<td>' + formatDate(d.createTime) + '</td>' +
                '<td><button class="btn-link" onclick="Dishes.showEdit(' + d.id + ')">编辑</button>' +
                '<button class="btn-link danger" onclick="Dishes.remove(' + d.id + ')">删除</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Dishes.goPage');
        container.innerHTML = html;
    },

    search() {
        this.name = document.getElementById('dishName').value.trim();
        this.windowId = document.getElementById('dishWindow').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    formHtml(dish) {
        const d = dish || {};
        let windowOpts = '<option value="">请选择窗口</option>';
        this.windowList.forEach(w => {
            windowOpts += '<option value="' + w.id + '"' + (d.windowId == w.id ? ' selected' : '') + '>' + escapeHtml(w.canteenName + '-' + w.name) + '</option>';
        });
        return '<div class="form-group"><label>菜品名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fDishName" value="' + escapeHtml(d.name || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>分类</label>' +
            '<input class="form-input full" id="fDishCategory" value="' + escapeHtml(d.category || '') + '" placeholder="如：川菜、粤菜"></div>' +
            '<div class="form-group"><label>价格</label>' +
            '<input class="form-input full" id="fDishPrice" type="number" step="0.01" value="' + (d.price || '') + '"></div></div>' +
            '<div class="form-group"><label>所属窗口</label>' +
            '<select class="form-select full" id="fDishWindow">' + windowOpts + '</select></div>' +
            '<div class="form-group"><label>图片URL</label>' +
            '<input class="form-input full" id="fDishImage" value="' + escapeHtml(d.imageUrl || '') + '"></div>' +
            '<div class="form-group"><label>描述</label>' +
            '<textarea class="form-textarea full" id="fDishDesc">' + escapeHtml(d.description || '') + '</textarea></div>';
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Dishes.save()">保存</button>';
        showModal('新增菜品', body, footer);
    },

    async showEdit(id) {
        const dish = await API.get('/dish/' + id);
        if (!dish) { Toast.error('菜品不存在'); return; }

        const body = this.formHtml(dish);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Dishes.save(' + id + ')">保存</button>';
        showModal('编辑菜品', body, footer);
    },

    async save(id) {
        const name = document.getElementById('fDishName').value.trim();
        if (!name) { Toast.error('请输入菜品名称'); return; }

        const body = {
            name,
            category: document.getElementById('fDishCategory').value.trim(),
            price: parseFloat(document.getElementById('fDishPrice').value) || null,
            windowId: parseInt(document.getElementById('fDishWindow').value) || null,
            imageUrl: document.getElementById('fDishImage').value.trim(),
            description: document.getElementById('fDishDesc').value.trim()
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/dish', body);
        } else {
            result = await API.post('/dish', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    },

    async remove(id) {
        if (!confirm('确定要删除该菜品吗？')) return;
        const result = await API.del('/dish/' + id);
        if (result && !result.__failed) {
            Toast.success('删除成功');
            this.loadData();
        }
    }
};

// ==================== Windows Module ====================
const Windows = {
    async render() {
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">窗口管理</span>' +
            '<button class="btn btn-primary" onclick="Windows.showAdd()">+ 新增窗口</button></div>' +
            '<div id="windowTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        const data = await API.get('/window/list');
        const container = document.getElementById('windowTable');
        if (!data || data.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>窗口名称</th><th>食堂</th><th>位置</th><th>经度</th><th>纬度</th><th>操作</th></tr></thead><tbody>';
        data.forEach(w => {
            html += '<tr><td>' + w.id + '</td><td>' + escapeHtml(w.name) + '</td><td>' + escapeHtml(w.canteenName || '-') + '</td>' +
                '<td>' + escapeHtml(w.location || '-') + '</td>' +
                '<td>' + (w.longitude || '-') + '</td><td>' + (w.latitude || '-') + '</td>' +
                '<td><button class="btn-link" onclick="Windows.showEdit(' + w.id + ')">编辑</button>' +
                '<button class="btn-link danger" onclick="Windows.remove(' + w.id + ')">删除</button></td></tr>';
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },

    formHtml(win) {
        const w = win || {};
        return '<div class="form-group"><label>窗口名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fWinName" value="' + escapeHtml(w.name || '') + '"></div>' +
            '<div class="form-group"><label>食堂名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fWinCanteen" value="' + escapeHtml(w.canteenName || '') + '"></div>' +
            '<div class="form-group"><label>位置</label>' +
            '<input class="form-input full" id="fWinLocation" value="' + escapeHtml(w.location || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>经度</label>' +
            '<input class="form-input full" id="fWinLng" type="number" step="0.000001" value="' + (w.longitude || '') + '"></div>' +
            '<div class="form-group"><label>纬度</label>' +
            '<input class="form-input full" id="fWinLat" type="number" step="0.000001" value="' + (w.latitude || '') + '"></div></div>';
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Windows.save()">保存</button>';
        showModal('新增窗口', body, footer);
    },

    async showEdit(id) {
        const win = await API.get('/window/' + id);
        if (!win) { Toast.error('窗口不存在'); return; }

        const body = this.formHtml(win);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Windows.save(' + id + ')">保存</button>';
        showModal('编辑窗口', body, footer);
    },

    async save(id) {
        const name = document.getElementById('fWinName').value.trim();
        const canteenName = document.getElementById('fWinCanteen').value.trim();
        if (!name || !canteenName) { Toast.error('请填写窗口名称和食堂名称'); return; }

        const body = {
            name,
            canteenName,
            location: document.getElementById('fWinLocation').value.trim(),
            longitude: parseFloat(document.getElementById('fWinLng').value) || null,
            latitude: parseFloat(document.getElementById('fWinLat').value) || null
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/window', body);
        } else {
            result = await API.post('/window', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
            Dishes.windowList = []; // force reload in dishes
        }
    },

    async remove(id) {
        if (!confirm('确定要删除该窗口吗？')) return;
        const result = await API.del('/window/' + id);
        if (result && !result.__failed) {
            Toast.success('删除成功');
            this.loadData();
            Dishes.windowList = [];
        }
    }
};

// ==================== Sample Records Module ====================
const Samples = {
    page: 1,
    startDate: '',
    endDate: '',
    windowId: '',
    status: '',
    windowList: [],

    statusBadge(status) {
        const map = {
            'NORMAL': '<span class="badge badge-green">正常</span>',
            'EXPIRED': '<span class="badge badge-orange">已过期</span>',
            'ABNORMAL': '<span class="badge badge-red">异常</span>',
            'DESTROYED': '<span class="badge badge-gray">已销毁</span>'
        };
        return map[status] || '<span class="badge badge-blue">' + escapeHtml(status || '-') + '</span>';
    },

    async render(page) {
        this.page = page || 1;
        if (this.windowList.length === 0) {
            const wl = await API.get('/window/list');
            this.windowList = wl || [];
        }

        let windowOpts = '<option value="">全部窗口</option>';
        this.windowList.forEach(w => {
            windowOpts += '<option value="' + w.id + '"' + (this.windowId == w.id ? ' selected' : '') + '>' + escapeHtml(w.canteenName + '-' + w.name) + '</option>';
        });

        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">留样记录</span></div>' +
            '<div class="toolbar">' +
            '<input class="form-input" type="date" id="sampleStart" value="' + this.startDate + '">' +
            '<span class="text-muted">至</span>' +
            '<input class="form-input" type="date" id="sampleEnd" value="' + this.endDate + '">' +
            '<select class="form-select" id="sampleWindow">' + windowOpts + '</select>' +
            '<select class="form-select" id="sampleStatus">' +
            '<option value="">全部状态</option>' +
            '<option value="NORMAL"' + (this.status === 'NORMAL' ? ' selected' : '') + '>正常</option>' +
            '<option value="EXPIRED"' + (this.status === 'EXPIRED' ? ' selected' : '') + '>已过期</option>' +
            '<option value="ABNORMAL"' + (this.status === 'ABNORMAL' ? ' selected' : '') + '>异常</option>' +
            '<option value="DESTROYED"' + (this.status === 'DESTROYED' ? ' selected' : '') + '>已销毁</option></select>' +
            '<button class="btn btn-default" onclick="Samples.search()">搜索</button>' +
            '<div class="toolbar-right"><button class="btn btn-primary" onclick="Samples.exportCSV()">导出CSV</button></div>' +
            '</div><div id="sampleTable">' + renderLoading() + '</div></div>';

        this.loadData();
    },

    async loadData() {
        let url = '/sample/list?pageNum=' + this.page + '&pageSize=10';
        if (this.startDate) url += '&startDate=' + this.startDate;
        if (this.endDate) url += '&endDate=' + this.endDate;
        if (this.windowId) url += '&windowId=' + this.windowId;
        if (this.status) url += '&status=' + this.status;
        const data = await API.get(url);
        const container = document.getElementById('sampleTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>留样编号</th><th>菜品</th><th>留样日期</th><th>重量(g)</th><th>温度(&deg;C)</th><th>过期时间</th><th>状态</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(r => {
            html += '<tr><td>' + escapeHtml(r.sampleNo) + '</td><td>' + escapeHtml(r.dishName || '-') + '</td>' +
                '<td>' + formatDate(r.sampleDate) + '</td><td>' + (r.weight || '-') + '</td>' +
                '<td>' + (r.temperature || '-') + '</td>' +
                '<td>' + formatDate(r.expireTime) + '</td>' +
                '<td>' + this.statusBadge(r.status) + '</td>' +
                '<td><button class="btn-link" onclick="Samples.showDetail(' + r.id + ')">详情</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Samples.goPage');
        container.innerHTML = html;
    },

    search() {
        this.startDate = document.getElementById('sampleStart').value;
        this.endDate = document.getElementById('sampleEnd').value;
        this.windowId = document.getElementById('sampleWindow').value;
        this.status = document.getElementById('sampleStatus').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    async showDetail(id) {
        const r = await API.get('/sample/detail/' + id);
        if (!r) { Toast.error('获取详情失败'); return; }

        const windowMap = {};
        this.windowList.forEach(w => { windowMap[w.id] = w.canteenName + '-' + w.name; });

        const body = '<div class="detail-grid">' +
            '<div class="detail-item"><div class="detail-label">留样编号</div><div class="detail-value">' + escapeHtml(r.sampleNo) + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">批次号</div><div class="detail-value">' + escapeHtml(r.batchNo || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">菜品名称</div><div class="detail-value">' + escapeHtml(r.dishName || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">所属窗口</div><div class="detail-value">' + escapeHtml(windowMap[r.windowId] || r.windowId || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">留样日期</div><div class="detail-value">' + formatDate(r.sampleDate) + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">过期时间</div><div class="detail-value">' + formatDate(r.expireTime) + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">重量(g)</div><div class="detail-value">' + (r.weight || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">温度(&deg;C)</div><div class="detail-value">' + (r.temperature || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">留样人</div><div class="detail-value">' + escapeHtml(r.staffName || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">状态</div><div class="detail-value">' + this.statusBadge(r.status) + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">经度</div><div class="detail-value">' + (r.longitude || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">纬度</div><div class="detail-value">' + (r.latitude || '-') + '</div></div>' +
            '<div class="detail-item full-width"><div class="detail-label">备注</div><div class="detail-value">' + escapeHtml(r.remark || '-') + '</div></div>' +
            '</div>';
        showLargeModal('留样详情 - ' + r.sampleNo, body, '<button class="btn btn-default" onclick="closeModal()">关闭</button>');
    },

    async exportCSV() {
        let url = '/sample/list?pageNum=1&pageSize=10000';
        if (this.startDate) url += '&startDate=' + this.startDate;
        if (this.endDate) url += '&endDate=' + this.endDate;
        if (this.windowId) url += '&windowId=' + this.windowId;
        if (this.status) url += '&status=' + this.status;
        const data = await API.get(url);
        if (!data || !data.records || data.records.length === 0) {
            Toast.warning('没有可导出的数据');
            return;
        }

        const headers = ['留样编号', '菜品名称', '留样日期', '重量(g)', '温度(℃)', '过期时间', '状态', '留样人', '备注'];
        const rows = data.records.map(r => [
            r.sampleNo, r.dishName, formatDate(r.sampleDate), r.weight, r.temperature,
            formatDate(r.expireTime), r.status, r.staffName || '', r.remark || ''
        ]);

        let csv = '\uFEFF' + headers.join(',') + '\n';
        rows.forEach(row => {
            csv += row.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',') + '\n';
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = '留样记录_' + formatDateShort(new Date()) + '.csv';
        link.click();
        URL.revokeObjectURL(link.href);
        Toast.success('导出成功');
    }
};

// ==================== Sample Rules Module ====================
const Rules = {
    async render() {
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">留样规则</span>' +
            '<button class="btn btn-primary" onclick="Rules.showAdd()">+ 新增规则</button></div>' +
            '<div id="ruleTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        const data = await API.get('/rule/list');
        const container = document.getElementById('ruleTable');
        if (!data || data.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>规则名称</th><th>保存时长(h)</th><th>最小重量(g)</th><th>温度范围(&deg;C)</th><th>围栏半径(m)</th><th>默认</th><th>操作</th></tr></thead><tbody>';
        data.forEach(r => {
            html += '<tr><td>' + r.id + '</td><td>' + escapeHtml(r.ruleName) + '</td>' +
                '<td>' + (r.keepHours || '-') + '</td><td>' + (r.minWeight || '-') + '</td>' +
                '<td>' + (r.temperatureMin || '-') + ' ~ ' + (r.temperatureMax || '-') + '</td>' +
                '<td>' + (r.fenceRadius || '-') + '</td>' +
                '<td>' + (r.isDefault === 1 ? '<span class="badge badge-green">是</span>' : '否') + '</td>' +
                '<td><button class="btn-link" onclick="Rules.showEdit(' + r.id + ')">编辑</button></td></tr>';
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },

    formHtml(rule) {
        const r = rule || {};
        return '<div class="form-group"><label>规则名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fRuleName" value="' + escapeHtml(r.ruleName || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>保存时长(小时)</label>' +
            '<input class="form-input full" id="fKeepHours" type="number" value="' + (r.keepHours || 48) + '"></div>' +
            '<div class="form-group"><label>最小留样重量(克)</label>' +
            '<input class="form-input full" id="fMinWeight" type="number" step="0.1" value="' + (r.minWeight || 125) + '"></div></div>' +
            '<div class="form-row"><div class="form-group"><label>最低温度(&deg;C)</label>' +
            '<input class="form-input full" id="fTempMin" type="number" step="0.1" value="' + (r.temperatureMin || 0) + '"></div>' +
            '<div class="form-group"><label>最高温度(&deg;C)</label>' +
            '<input class="form-input full" id="fTempMax" type="number" step="0.1" value="' + (r.temperatureMax || 10) + '"></div></div>' +
            '<div class="form-row"><div class="form-group"><label>围栏半径(米)</label>' +
            '<input class="form-input full" id="fFenceRadius" type="number" value="' + (r.fenceRadius || 200) + '"></div>' +
            '<div class="form-group"><label>是否默认</label>' +
            '<select class="form-select full" id="fIsDefault">' +
            '<option value="0"' + (r.isDefault !== 1 ? ' selected' : '') + '>否</option>' +
            '<option value="1"' + (r.isDefault === 1 ? ' selected' : '') + '>是</option></select></div></div>';
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Rules.save()">保存</button>';
        showModal('新增规则', body, footer);
    },

    async showEdit(id) {
        const allRules = await API.get('/rule/list');
        const rule = allRules ? allRules.find(r => r.id === id) : null;
        if (!rule) { Toast.error('规则不存在'); return; }

        const body = this.formHtml(rule);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Rules.save(' + id + ')">保存</button>';
        showModal('编辑规则', body, footer);
    },

    async save(id) {
        const ruleName = document.getElementById('fRuleName').value.trim();
        if (!ruleName) { Toast.error('请输入规则名称'); return; }

        const body = {
            ruleName,
            keepHours: parseInt(document.getElementById('fKeepHours').value) || 48,
            minWeight: parseFloat(document.getElementById('fMinWeight').value) || 125,
            temperatureMin: parseFloat(document.getElementById('fTempMin').value) || 0,
            temperatureMax: parseFloat(document.getElementById('fTempMax').value) || 10,
            fenceRadius: parseInt(document.getElementById('fFenceRadius').value) || 200,
            isDefault: parseInt(document.getElementById('fIsDefault').value)
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/rule', body);
        } else {
            result = await API.post('/rule', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    }
};

// ==================== Feedbacks Module ====================
const Feedbacks = {
    page: 1,
    status: '',

    async render(page) {
        this.page = page || 1;
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">反馈管理</span></div>' +
            '<div class="toolbar">' +
            '<select class="form-select" id="fbStatus" onchange="Feedbacks.search()">' +
            '<option value="">全部状态</option>' +
            '<option value="PENDING"' + (this.status === 'PENDING' ? ' selected' : '') + '>待处理</option>' +
            '<option value="PROCESSING"' + (this.status === 'PROCESSING' ? ' selected' : '') + '>处理中</option>' +
            '<option value="RESOLVED"' + (this.status === 'RESOLVED' ? ' selected' : '') + '>已解决</option>' +
            '<option value="REJECTED"' + (this.status === 'REJECTED' ? ' selected' : '') + '>已驳回</option></select>' +
            '<button class="btn btn-default" onclick="Feedbacks.search()">筛选</button>' +
            '</div><div id="fbTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        let url = '/feedback/list?pageNum=' + this.page + '&pageSize=10';
        if (this.status) url += '&status=' + this.status;
        const data = await API.get(url);
        const container = document.getElementById('fbTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>用户</th><th>类型</th><th>内容</th><th>状态</th><th>时间</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(f => {
            const statusMap = {
                'PENDING': '<span class="badge badge-orange">待处理</span>',
                'PROCESSING': '<span class="badge badge-blue">处理中</span>',
                'RESOLVED': '<span class="badge badge-green">已解决</span>',
                'REJECTED': '<span class="badge badge-gray">已驳回</span>'
            };
            const contentShort = f.content && f.content.length > 30 ? f.content.substring(0, 30) + '...' : f.content;
            html += '<tr><td>' + f.id + '</td><td>' + escapeHtml(f.userName || '-') + '</td>' +
                '<td>' + escapeHtml(f.type || '-') + '</td>' +
                '<td>' + escapeHtml(contentShort || '-') + '</td>' +
                '<td>' + (statusMap[f.status] || f.status) + '</td>' +
                '<td>' + formatDate(f.createTime) + '</td>' +
                '<td><button class="btn-link" onclick="Feedbacks.showDetail(' + f.id + ')">查看</button>' +
                (f.status === 'PENDING' || f.status === 'PROCESSING' ? '<button class="btn-link" onclick="Feedbacks.showHandle(' + f.id + ')">处理</button>' : '') +
                '</td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Feedbacks.goPage');
        container.innerHTML = html;
    },

    search() {
        this.status = document.getElementById('fbStatus').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    async showDetail(id) {
        const f = await API.get('/feedback/' + id);
        if (!f) { Toast.error('获取详情失败'); return; }

        const statusMap = {
            'PENDING': '<span class="badge badge-orange">待处理</span>',
            'PROCESSING': '<span class="badge badge-blue">处理中</span>',
            'RESOLVED': '<span class="badge badge-green">已解决</span>',
            'REJECTED': '<span class="badge badge-gray">已驳回</span>'
        };

        const body = '<div class="detail-grid">' +
            '<div class="detail-item"><div class="detail-label">反馈用户</div><div class="detail-value">' + escapeHtml(f.userName || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">反馈类型</div><div class="detail-value">' + escapeHtml(f.type || '-') + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">状态</div><div class="detail-value">' + (statusMap[f.status] || f.status) + '</div></div>' +
            '<div class="detail-item"><div class="detail-label">提交时间</div><div class="detail-value">' + formatDate(f.createTime) + '</div></div>' +
            '<div class="detail-item full-width"><div class="detail-label">反馈内容</div><div class="detail-value">' + escapeHtml(f.content || '-') + '</div></div>' +
            (f.reply ? '<div class="detail-item full-width"><div class="detail-label">处理回复</div><div class="detail-value">' + escapeHtml(f.reply) + '</div></div>' : '') +
            (f.handleTime ? '<div class="detail-item"><div class="detail-label">处理时间</div><div class="detail-value">' + formatDate(f.handleTime) + '</div></div>' : '') +
            '</div>';
        showLargeModal('反馈详情 #' + f.id, body, '<button class="btn btn-default" onclick="closeModal()">关闭</button>');
    },

    async showHandle(id) {
        const body = '<div class="form-group"><label>处理状态</label>' +
            '<select class="form-select full" id="fFbStatus">' +
            '<option value="PROCESSING">处理中</option>' +
            '<option value="RESOLVED">已解决</option>' +
            '<option value="REJECTED">已驳回</option></select></div>' +
            '<div class="form-group"><label>回复内容</label>' +
            '<textarea class="form-textarea full" id="fFbReply" placeholder="请输入回复内容"></textarea></div>';
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Feedbacks.handle(' + id + ')">提交</button>';
        showModal('处理反馈 #' + id, body, footer);
    },

    async handle(id) {
        const status = document.getElementById('fFbStatus').value;
        const reply = document.getElementById('fFbReply').value.trim();
        const result = await API.put('/feedback/' + id + '/handle', { status, reply });
        if (result && !result.__failed) {
            Toast.success('处理成功');
            closeModal();
            this.loadData();
        }
    }
};

// ==================== Operation Logs Module ====================
const Logs = {
    page: 1,
    module: '',

    async render(page) {
        this.page = page || 1;
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">操作日志</span></div>' +
            '<div class="toolbar">' +
            '<select class="form-select" id="logModule" onchange="Logs.search()">' +
            '<option value="">全部模块</option>' +
            '<option value="用户"' + (this.module === '用户' ? ' selected' : '') + '>用户</option>' +
            '<option value="菜品"' + (this.module === '菜品' ? ' selected' : '') + '>菜品</option>' +
            '<option value="窗口"' + (this.module === '窗口' ? ' selected' : '') + '>窗口</option>' +
            '<option value="留样"' + (this.module === '留样' ? ' selected' : '') + '>留样</option>' +
            '<option value="反馈"' + (this.module === '反馈' ? ' selected' : '') + '>反馈</option>' +
            '<option value="规则"' + (this.module === '规则' ? ' selected' : '') + '>规则</option>' +
            '<option value="文章"' + (this.module === '文章' ? ' selected' : '') + '>文章</option></select>' +
            '<button class="btn btn-default" onclick="Logs.search()">筛选</button>' +
            '</div><div id="logTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        let url = '/log/list?pageNum=' + this.page + '&pageSize=15';
        if (this.module) url += '&module=' + encodeURIComponent(this.module);
        const data = await API.get(url);
        const container = document.getElementById('logTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>用户</th><th>模块</th><th>操作</th><th>方法</th><th>IP</th><th>时间</th></tr></thead><tbody>';
        data.records.forEach(l => {
            html += '<tr><td>' + l.id + '</td><td>' + escapeHtml(l.username || '-') + '</td>' +
                '<td>' + escapeHtml(l.module || '-') + '</td><td>' + escapeHtml(l.action || '-') + '</td>' +
                '<td>' + escapeHtml(l.method || '-') + '</td><td>' + escapeHtml(l.ip || '-') + '</td>' +
                '<td>' + formatDate(l.createTime) + '</td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Logs.goPage');
        container.innerHTML = html;
    },

    search() {
        this.module = document.getElementById('logModule').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    }
};

// ==================== Articles Module ====================
const Articles = {
    page: 1,
    type: '',

    async render(page) {
        this.page = page || 1;
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">食安知识</span></div>' +
            '<div class="toolbar">' +
            '<select class="form-select" id="articleType" onchange="Articles.search()">' +
            '<option value="">全部类型</option>' +
            '<option value="NEWS"' + (this.type === 'NEWS' ? ' selected' : '') + '>新闻动态</option>' +
            '<option value="KNOWLEDGE"' + (this.type === 'KNOWLEDGE' ? ' selected' : '') + '>食安知识</option>' +
            '<option value="NOTICE"' + (this.type === 'NOTICE' ? ' selected' : '') + '>公告通知</option></select>' +
            '<button class="btn btn-default" onclick="Articles.search()">筛选</button>' +
            '<div class="toolbar-right"><button class="btn btn-primary" onclick="Articles.showAdd()">+ 发布文章</button></div>' +
            '</div><div id="articleTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        let url = '/article/list?pageNum=' + this.page + '&pageSize=10';
        if (this.type) url += '&type=' + encodeURIComponent(this.type);
        const data = await API.get(url);
        const container = document.getElementById('articleTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>标题</th><th>类型</th><th>作者</th><th>阅读量</th><th>发布时间</th><th>操作</th></tr></thead><tbody>';
        const typeMap = { 'NEWS': '新闻动态', 'KNOWLEDGE': '食安知识', 'NOTICE': '公告通知' };
        data.records.forEach(a => {
            html += '<tr><td>' + a.id + '</td><td>' + escapeHtml(a.title) + '</td>' +
                '<td><span class="badge badge-blue">' + escapeHtml(typeMap[a.type] || a.type || '-') + '</span></td>' +
                '<td>' + escapeHtml(a.author || '-') + '</td>' +
                '<td>' + (a.viewCount || 0) + '</td>' +
                '<td>' + formatDate(a.createTime) + '</td>' +
                '<td><button class="btn-link" onclick="Articles.showEdit(' + a.id + ')">编辑</button>' +
                '<button class="btn-link danger" onclick="Articles.remove(' + a.id + ')">删除</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Articles.goPage');
        container.innerHTML = html;
    },

    search() {
        this.type = document.getElementById('articleType').value;
        this.page = 1;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    formHtml(article) {
        const a = article || {};
        return '<div class="form-group"><label>标题 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fArticleTitle" value="' + escapeHtml(a.title || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>类型</label>' +
            '<select class="form-select full" id="fArticleType">' +
            '<option value="KNOWLEDGE"' + (a.type === 'KNOWLEDGE' ? ' selected' : '') + '>食安知识</option>' +
            '<option value="NEWS"' + (a.type === 'NEWS' ? ' selected' : '') + '>新闻动态</option>' +
            '<option value="NOTICE"' + (a.type === 'NOTICE' ? ' selected' : '') + '>公告通知</option></select></div>' +
            '<div class="form-group"><label>作者</label>' +
            '<input class="form-input full" id="fArticleAuthor" value="' + escapeHtml(a.author || '') + '"></div></div>' +
            '<div class="form-group"><label>封面图URL</label>' +
            '<input class="form-input full" id="fArticleCover" value="' + escapeHtml(a.coverImage || '') + '"></div>' +
            '<div class="form-group"><label>内容 <span class="required">*</span></label>' +
            '<textarea class="form-textarea full" id="fArticleContent" style="min-height:200px;">' + escapeHtml(a.content || '') + '</textarea></div>';
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Articles.save()">发布</button>';
        showLargeModal('发布文章', body, footer);
    },

    async showEdit(id) {
        const article = await API.get('/article/' + id);
        if (!article) { Toast.error('文章不存在'); return; }

        const body = this.formHtml(article);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Articles.save(' + id + ')">保存</button>';
        showLargeModal('编辑文章', body, footer);
    },

    async save(id) {
        const title = document.getElementById('fArticleTitle').value.trim();
        const content = document.getElementById('fArticleContent').value.trim();
        if (!title) { Toast.error('请输入标题'); return; }
        if (!content) { Toast.error('请输入内容'); return; }

        const body = {
            title,
            content,
            type: document.getElementById('fArticleType').value,
            author: document.getElementById('fArticleAuthor').value.trim(),
            coverImage: document.getElementById('fArticleCover').value.trim()
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/article', body);
        } else {
            result = await API.post('/article', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '发布成功');
            closeModal();
            this.loadData();
        }
    },

    async remove(id) {
        if (!confirm('确定要删除该文章吗？')) return;
        const result = await API.del('/article/' + id);
        if (result && !result.__failed) {
            Toast.success('删除成功');
            this.loadData();
        }
    }
};

// ==================== Meal Times Module ====================
const MealTimes = {
    async render() {
        const content = document.getElementById('mainContent');
        content.innerHTML = '<div class="panel"><div class="panel-header"><span class="panel-title">餐次管理</span>' +
            '<button class="btn btn-primary" onclick="MealTimes.showAdd()">+ 新增餐次</button></div>' +
            '<div id="mealtimeTable">' + renderLoading() + '</div></div>';
        this.loadData();
    },

    async loadData() {
        const data = await API.get('/mealtime/list');
        const container = document.getElementById('mealtimeTable');
        if (!data || data.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="5">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>餐次名称</th><th>开始时间</th><th>结束时间</th><th>操作</th></tr></thead><tbody>';
        data.forEach(m => {
            html += '<tr><td>' + m.id + '</td><td>' + escapeHtml(m.name) + '</td>' +
                '<td>' + (m.startTime || '-') + '</td><td>' + (m.endTime || '-') + '</td>' +
                '<td><button class="btn-link" onclick="MealTimes.showEdit(' + m.id + ')">编辑</button></td></tr>';
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },

    formHtml(mt) {
        const m = mt || {};
        // Format time values: strip seconds if present for time input compatibility
        let startVal = m.startTime || '';
        let endVal = m.endTime || '';
        if (startVal && startVal.length > 5) startVal = startVal.substring(0, 5);
        if (endVal && endVal.length > 5) endVal = endVal.substring(0, 5);

        return '<div class="form-group"><label>餐次名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fMealName" value="' + escapeHtml(m.name || '') + '" placeholder="如：早餐、午餐、晚餐"></div>' +
            '<div class="form-row"><div class="form-group"><label>开始时间</label>' +
            '<input class="form-input full" type="time" id="fMealStart" value="' + startVal + '"></div>' +
            '<div class="form-group"><label>结束时间</label>' +
            '<input class="form-input full" type="time" id="fMealEnd" value="' + endVal + '"></div></div>';
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="MealTimes.save()">保存</button>';
        showModal('新增餐次', body, footer);
    },

    async showEdit(id) {
        const allData = await API.get('/mealtime/list');
        const mt = allData ? allData.find(m => m.id === id) : null;
        if (!mt) { Toast.error('餐次不存在'); return; }

        const body = this.formHtml(mt);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="MealTimes.save(' + id + ')">保存</button>';
        showModal('编辑餐次', body, footer);
    },

    async save(id) {
        const name = document.getElementById('fMealName').value.trim();
        if (!name) { Toast.error('请输入餐次名称'); return; }

        const startTime = document.getElementById('fMealStart').value;
        const endTime = document.getElementById('fMealEnd').value;

        const body = {
            name,
            startTime: startTime ? startTime + ':00' : null,
            endTime: endTime ? endTime + ':00' : null
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/mealtime', body);
        } else {
            result = await API.post('/mealtime', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    }
};

// ==================== Batches Module ====================
const Batches = {
    page: 1,

    async render() {
        document.getElementById('mainContent').innerHTML = `
            <div class="page-header">
                <h2>批次管理</h2>
                <button class="btn btn-primary" onclick="Batches.showAdd()">新增批次</button>
            </div>
            <div id="batchesContent"></div>
        `;
        this.loadData();
    },

    goPage(p) {
        this.page = p;
        this.loadData();
    },

    async loadData() {
        const data = await API.get('/batch/list?pageNum=' + this.page + '&pageSize=10');
        if (!data || data.__failed) return;
        const pageData = data.data || data;
        const list = pageData.records || pageData || [];

        let html = '<table class="data-table"><thead><tr>' +
            '<th>ID</th><th>批次号</th><th>名称</th><th>供应商</th>' +
            '<th>生产日期</th><th>保质期至</th><th>数量</th><th>状态</th><th>操作</th>' +
            '</tr></thead><tbody>';
        if (list.length === 0) {
            html += '<tr><td colspan="9" class="empty-cell">暂无数据</td></tr>';
        }
        list.forEach(item => {
            html += '<tr>' +
                '<td>' + item.id + '</td>' +
                '<td>' + escapeHtml(item.batchNo || '') + '</td>' +
                '<td>' + escapeHtml(item.name || '') + '</td>' +
                '<td>' + escapeHtml(item.supplier || '') + '</td>' +
                '<td>' + (item.productionDate ? item.productionDate.substring(0, 10) : '') + '</td>' +
                '<td>' + (item.expiryDate ? item.expiryDate.substring(0, 10) : '') + '</td>' +
                '<td>' + (item.quantity || '') + ' ' + escapeHtml(item.unit || '') + '</td>' +
                '<td>' + (item.status === 1 ? '<span class="tag tag-success">启用</span>' : '<span class="tag tag-danger">停用</span>') + '</td>' +
                '<td>' +
                    '<button class="btn btn-sm" onclick="Batches.showEdit(' + item.id + ')">编辑</button> ' +
                    '<button class="btn btn-sm btn-danger" onclick="Batches.remove(' + item.id + ')">删除</button>' +
                '</td></tr>';
        });
        html += '</tbody></table>';
        html += renderPagination(pageData.current || this.page, pageData.total || 0, pageData.pages || 1, 'Batches.goPage');
        document.getElementById('batchesContent').innerHTML = html;
    },

    formHtml(item) {
        item = item || {};
        return (item.id ? '<input type="hidden" id="m_id" value="' + item.id + '">' : '') +
            '<div class="form-group"><label>批次号</label><input class="form-input" id="m_batchNo" value="' + escapeHtml(item.batchNo || '') + '" placeholder="如：PC20260301001"></div>' +
            '<div class="form-group"><label>名称</label><input class="form-input" id="m_name" value="' + escapeHtml(item.name || '') + '" placeholder="批次名称"></div>' +
            '<div class="form-group"><label>供应商</label><input class="form-input" id="m_supplier" value="' + escapeHtml(item.supplier || '') + '" placeholder="供应商名称"></div>' +
            '<div class="form-group"><label>生产日期</label><input class="form-input" id="m_productionDate" type="date" value="' + (item.productionDate ? item.productionDate.substring(0, 10) : '') + '"></div>' +
            '<div class="form-group"><label>保质期至</label><input class="form-input" id="m_expiryDate" type="date" value="' + (item.expiryDate ? item.expiryDate.substring(0, 10) : '') + '"></div>' +
            '<div class="form-group"><label>数量</label><input class="form-input" id="m_quantity" type="number" value="' + (item.quantity || '') + '" placeholder="数量"></div>' +
            '<div class="form-group"><label>单位</label><input class="form-input" id="m_unit" value="' + escapeHtml(item.unit || '') + '" placeholder="如：公斤、箱"></div>' +
            (item.id ? '<div class="form-group"><label>状态</label><select class="form-input" id="m_status"><option value="1"' + (item.status === 1 ? ' selected' : '') + '>启用</option><option value="0"' + (item.status === 0 ? ' selected' : '') + '>停用</option></select></div>' : '');
    },

    showAdd() {
        const body = this.formHtml();
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Batches.save()">保存</button>';
        showModal('新增批次', body, footer);
    },

    async showEdit(id) {
        const data = await API.get('/batch/list?pageNum=1&pageSize=100');
        if (!data || data.__failed) return;
        const pageData = data.data || data;
        const list = pageData.records || pageData || [];
        const item = list.find(i => i.id === id);
        if (!item) return;

        const body = this.formHtml(item);
        const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Batches.save(' + id + ')">保存</button>';
        showModal('编辑批次', body, footer);
    },

    async save(id) {
        const body = {
            batchNo: document.getElementById('m_batchNo').value.trim(),
            name: document.getElementById('m_name').value.trim(),
            supplier: document.getElementById('m_supplier').value.trim(),
            productionDate: document.getElementById('m_productionDate').value || null,
            expiryDate: document.getElementById('m_expiryDate').value || null,
            quantity: document.getElementById('m_quantity').value || null,
            unit: document.getElementById('m_unit').value.trim()
        };
        if (!body.batchNo || !body.name) {
            Toast.error('批次号和名称不能为空');
            return;
        }
        let result;
        if (id) {
            body.id = id;
            const statusEl = document.getElementById('m_status');
            if (statusEl) body.status = parseInt(statusEl.value);
            result = await API.put('/batch', body);
        } else {
            result = await API.post('/batch', body);
        }
        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    },

    async remove(id) {
        if (!confirm('确定要删除此批次吗？')) return;
        const result = await API.delete('/batch/' + id);
        if (result && !result.__failed) {
            Toast.success('删除成功');
            this.loadData();
        }
    }
};

Object.assign(Users, {
    async loadData() {
        let url = '/user/list?pageNum=' + this.page + '&pageSize=10';
        if (this.keyword) url += '&keyword=' + encodeURIComponent(this.keyword);
        if (this.role) url += '&role=' + this.role;
        const data = await API.get(url);
        const container = document.getElementById('userTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }
        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        const currentUser = API.getUser() || {};
        const currentIsSuperAdmin = isSuperAdmin(currentUser);
        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>用户名</th><th>姓名</th><th>手机号</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(u => {
            const canManage = !u.superAdmin && (currentIsSuperAdmin || u.role !== 'ADMIN');
            const isSelf = currentUser.id === u.id;
            html += '<tr><td>' + u.id + '</td><td><div class="user-name-cell"><strong>' + escapeHtml(u.username) + '</strong>' +
                (u.superAdmin ? '<span class="user-protect-tip">系统保护</span>' : '') +
                '</div></td><td>' + escapeHtml(u.realName || '-') + '</td>' +
                '<td>' + escapeHtml(u.phone || '-') + '</td><td>' + getUserRoleHtml(u) + '</td>' +
                '<td>' + (u.status === 1 ? '<span class="badge badge-green">正常</span>' : '<span class="badge badge-gray">禁用</span>') + '</td>' +
                '<td><button class="btn-link" onclick="Users.showEdit(' + u.id + ')">编辑</button>' +
                '<button class="btn-link ' + (u.status === 1 ? 'danger' : '') + ' ' + (!canManage || isSelf ? 'disabled' : '') + '" ' +
                (!canManage || isSelf ? 'disabled' : 'onclick="Users.toggleStatus(' + u.id + ')"') + '>' +
                (isSelf ? '当前账号' : (!canManage ? '受保护' : (u.status === 1 ? '禁用' : '启用'))) + '</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Users.goPage');
        container.innerHTML = html;
    },

    showAdd() {
        const currentUser = API.getUser() || {};
        const body = this.formHtml();
        if (!isSuperAdmin(currentUser)) {
            Toast.warning('普通管理员只能创建工作人员和就餐者账号');
        }
        showModal('新增用户', body,
            '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Users.save()">保存</button>');
    },

    async showEdit(id) {
        const allData = await API.get('/user/list?pageNum=1&pageSize=100');
        const user = allData && allData.records ? allData.records.find(u => u.id === id) : null;
        if (!user) {
            Toast.error('用户不存在');
            return;
        }

        const currentUser = API.getUser() || {};
        if (!isSuperAdmin(currentUser) && (user.superAdmin || user.role === 'ADMIN')) {
            Toast.error('只有超级管理员可以编辑管理员账号');
            return;
        }

        showModal('编辑用户', this.formHtml(user),
            '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Users.save(' + id + ')">保存</button>');
    },

    formHtml(user) {
        const u = user || {};
        const currentUser = API.getUser() || {};
        const canAssignAdmin = isSuperAdmin(currentUser);
        const roleOptions = (canAssignAdmin
            ? '<option value="ADMIN"' + (u.role === 'ADMIN' ? ' selected' : '') + '>管理员</option>'
            : '') +
            '<option value="STAFF"' + (u.role === 'STAFF' ? ' selected' : '') + '>工作人员</option>' +
            '<option value="DINER"' + ((u.role === 'DINER' || !u.role) ? ' selected' : '') + '>就餐者</option>';

        return '<div class="form-group"><label>用户名 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fUsername" value="' + escapeHtml(u.username || '') + '" ' + (u.id ? 'readonly' : '') + '></div>' +
            '<div class="form-group"><label>密码 ' + (u.id ? '(留空则不修改)' : '<span class="required">*</span>') + '</label>' +
            '<input class="form-input full" type="password" id="fPassword"></div>' +
            '<div class="form-row"><div class="form-group"><label>姓名</label>' +
            '<input class="form-input full" id="fRealName" value="' + escapeHtml(u.realName || '') + '"></div>' +
            '<div class="form-group"><label>手机号</label>' +
            '<input class="form-input full" id="fPhone" value="' + escapeHtml(u.phone || '') + '"></div></div>' +
            '<div class="form-group"><label>角色</label><select class="form-select full" id="fRole">' + roleOptions + '</select></div>' +
            (!canAssignAdmin ? '<div class="form-tip">管理员账号只能由超级管理员创建或调整。</div>' : '');
    }
});

Users.loadData = async function() {
    let url = '/user/list?pageNum=' + this.page + '&pageSize=10';
    if (this.keyword) url += '&keyword=' + encodeURIComponent(this.keyword);
    if (this.role) url += '&role=' + this.role;
    const data = await API.get(url);
    const container = document.getElementById('userTable');
    if (!data || !data.records) {
        container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
        return;
    }
    if (data.records.length === 0) {
        container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
        return;
    }

    const currentUser = API.getUser() || {};
    const currentIsSuperAdmin = isSuperAdmin(currentUser);
    let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
        '<th>ID</th><th>用户名</th><th>姓名</th><th>手机号</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody>';
    data.records.forEach(u => {
        const canManage = !u.superAdmin && (currentIsSuperAdmin || u.role !== 'ADMIN');
        const isSelf = currentUser.id === u.id;
        html += '<tr><td>' + u.id + '</td><td><div class="user-name-cell"><strong>' + escapeHtml(u.username) + '</strong>' +
            (u.superAdmin ? '<span class="user-protect-tip">系统保护</span>' : '') +
            '</div></td><td>' + escapeHtml(u.realName || '-') + '</td>' +
            '<td>' + escapeHtml(u.phone || '-') + '</td><td>' + getUserRoleHtml(u) + '</td>' +
            '<td>' + (u.status === 1 ? '<span class="badge badge-green">正常</span>' : '<span class="badge badge-gray">禁用</span>') + '</td>' +
            '<td><button class="btn-link" onclick="Users.showEdit(' + u.id + ')">编辑</button>' +
            '<button class="btn-link ' + (u.status === 1 ? 'danger' : '') + ' ' + (!canManage || isSelf ? 'disabled' : '') + '" ' +
            (!canManage || isSelf ? 'disabled' : 'onclick="Users.toggleStatus(' + u.id + ')"') + '>' +
            (isSelf ? '当前账号' : (!canManage ? '受保护' : (u.status === 1 ? '禁用' : '启用'))) + '</button>' +
            '<button class="btn-link danger ' + (!canManage || isSelf ? 'disabled' : '') + '" ' +
            (!canManage || isSelf ? 'disabled' : 'onclick="Users.remove(' + u.id + ')"') + '>' +
            (isSelf ? '不可删除' : (!canManage ? '不可删除' : '删除')) + '</button></td></tr>';
    });
    html += '</tbody></table></div>';
    html += renderPagination(data.current, data.total, data.pages, 'Users.goPage');
    container.innerHTML = html;
};

Users.remove = async function(id) {
    if (!confirm('确定要删除该用户吗？')) {
        return;
    }
    const result = await API.del('/user/' + id);
    if (result && !result.__failed) {
        Toast.success('删除成功');
        this.loadData();
    }
};

Object.assign(Dishes, {
    renderImagePicker(url) {
        const imageHtml = url ? '<img class="upload-preview-image" src="' + escapeHtml(url) + '" alt="菜品图片">' :
            '<div class="upload-empty">上传后在这里预览</div>';
        const statusText = url ? '已上传图片' : '未上传图片';
        return '<div class="image-uploader">' +
            '<input type="hidden" id="fDishImage" value="' + escapeHtml(url || '') + '">' +
            '<div class="upload-preview" id="dishImagePreview">' + imageHtml + '</div>' +
            '<div class="upload-actions">' +
            '<label class="btn btn-default file-btn">上传图片<input type="file" accept="image/*" onchange="Dishes.onImageSelected(event)"></label>' +
            '<button class="btn btn-default" type="button" onclick="Dishes.clearImage()">清空</button>' +
            '<div class="form-tip" id="dishImageStatus">' + statusText + '</div>' +
            '</div></div>';
    },

    updateImagePreview(url) {
        const input = document.getElementById('fDishImage');
        const preview = document.getElementById('dishImagePreview');
        const status = document.getElementById('dishImageStatus');
        if (input) input.value = url || '';
        if (preview) {
            preview.innerHTML = url
                ? '<img class="upload-preview-image" src="' + escapeHtml(url) + '" alt="菜品图片">'
                : '<div class="upload-empty">上传后在这里预览</div>';
        }
        if (status) status.textContent = url ? '已上传图片' : '未上传图片';
    },

    async onImageSelected(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        Toast.warning('正在上传图片...');
        const result = await API.upload(file);
        if (result && !result.__failed) {
            this.updateImagePreview(result);
            Toast.success('图片上传成功');
        }
        event.target.value = '';
    },

    clearImage() {
        this.updateImagePreview('');
    },

    async loadData() {
        let url = '/dish/list?pageNum=' + this.page + '&pageSize=10';
        if (this.name) url += '&name=' + encodeURIComponent(this.name);
        if (this.windowId) url += '&windowId=' + this.windowId;
        const data = await API.get(url);
        const container = document.getElementById('dishTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }
        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        const windowMap = {};
        this.windowList.forEach(w => { windowMap[w.id] = w.canteenName + '-' + w.name; });

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>图片</th><th>菜品名称</th><th>分类</th><th>所属窗口</th><th>价格</th><th>创建时间</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(d => {
            html += '<tr><td>' + d.id + '</td><td>' + renderImageThumb(d.imageUrl, d.name) + '</td><td>' + escapeHtml(d.name) + '</td>' +
                '<td>' + escapeHtml(d.category || '-') + '</td>' +
                '<td>' + escapeHtml(windowMap[d.windowId] || d.windowId || '-') + '</td>' +
                '<td>' + (d.price != null ? d.price + ' 元' : '-') + '</td>' +
                '<td>' + formatDate(d.createTime) + '</td>' +
                '<td><button class="btn-link" onclick="Dishes.showEdit(' + d.id + ')">编辑</button>' +
                '<button class="btn-link danger" onclick="Dishes.remove(' + d.id + ')">删除</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Dishes.goPage');
        container.innerHTML = html;
    },

    formHtml(dish) {
        const d = dish || {};
        let windowOpts = '<option value="">请选择窗口</option>';
        this.windowList.forEach(w => {
            windowOpts += '<option value="' + w.id + '"' + (d.windowId == w.id ? ' selected' : '') + '>' + escapeHtml(w.canteenName + '-' + w.name) + '</option>';
        });
        return '<div class="form-group"><label>菜品名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fDishName" value="' + escapeHtml(d.name || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>分类</label>' +
            '<input class="form-input full" id="fDishCategory" value="' + escapeHtml(d.category || '') + '" placeholder="如：热菜、主食"></div>' +
            '<div class="form-group"><label>价格</label>' +
            '<input class="form-input full" id="fDishPrice" type="number" step="0.01" value="' + (d.price || '') + '"></div></div>' +
            '<div class="form-group"><label>所属窗口</label><select class="form-select full" id="fDishWindow">' + windowOpts + '</select></div>' +
            '<div class="form-group"><label>菜品图片</label>' + this.renderImagePicker(d.imageUrl || '') + '</div>' +
            '<div class="form-group"><label>描述</label><textarea class="form-textarea full" id="fDishDesc">' + escapeHtml(d.description || '') + '</textarea></div>';
    },

    showAdd() {
        showModal('新增菜品', this.formHtml(),
            '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Dishes.save()">保存</button>');
    },

    async showEdit(id) {
        const dish = await API.get('/dish/' + id);
        if (!dish) {
            Toast.error('菜品不存在');
            return;
        }
        showModal('编辑菜品', this.formHtml(dish),
            '<button class="btn btn-default" onclick="closeModal()">取消</button>' +
            '<button class="btn btn-primary" onclick="Dishes.save(' + id + ')">保存</button>');
    },

    async save(id) {
        const name = document.getElementById('fDishName').value.trim();
        if (!name) {
            Toast.error('请输入菜品名称');
            return;
        }
        const body = {
            name,
            category: document.getElementById('fDishCategory').value.trim(),
            price: parseFloat(document.getElementById('fDishPrice').value) || null,
            windowId: parseInt(document.getElementById('fDishWindow').value) || null,
            imageUrl: document.getElementById('fDishImage').value.trim(),
            description: document.getElementById('fDishDesc').value.trim()
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/dish', body);
        } else {
            result = await API.post('/dish', body);
        }
        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    }
});

const originalSampleShowDetail = Samples.showDetail.bind(Samples);
Samples.showDetail = async function(id) {
    await originalSampleShowDetail(id);
    const detailGrid = document.querySelector('.detail-grid');
    const modalBody = document.querySelector('#modalOverlay .modal-body .detail-grid');
    if (!detailGrid || !modalBody) return;
    const record = await API.get('/sample/detail/' + id);
    if (!record || record.__failed || !record.imageUrl) return;
    const imageBlock = document.createElement('div');
    imageBlock.className = 'detail-item full-width';
    imageBlock.innerHTML = '<div class="detail-label">留样照片</div><div class="detail-value">' + renderImageThumb(record.imageUrl, record.dishName || '留样照片') + '</div>';
    modalBody.appendChild(imageBlock);
};

function normalizeAssetUrl(url) {
    if (!url) return '';
    if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
    if (url.startsWith('/api/')) return url;
    if (url.startsWith('/upload/')) return API.BASE + url;
    return url;
}

function renderImageThumb(url, alt) {
    if (!url) return '<div class="thumb-placeholder">鏃犲浘</div>';
    return '<div class="thumb-box"><img class="thumb-img" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="' + escapeHtml(alt || '鍥剧墖') + '"></div>';
}

Dishes.renderImagePicker = function(url) {
    const imageHtml = url
        ? '<img class="upload-preview-image" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="鑿滃搧鍥剧墖">'
        : '<div class="upload-empty">涓婁紶鍚庡湪杩欓噷棰勮</div>';
    const statusText = url ? '宸蹭笂浼犲浘鐗?' : '鏈笂浼犲浘鐗?';
    return '<div class="image-uploader">' +
        '<input type="hidden" id="fDishImage" value="' + escapeHtml(url || '') + '">' +
        '<div class="upload-preview" id="dishImagePreview">' + imageHtml + '</div>' +
        '<div class="upload-actions">' +
        '<label class="btn btn-default file-btn">涓婁紶鍥剧墖<input type="file" accept="image/*" onchange="Dishes.onImageSelected(event)"></label>' +
        '<button class="btn btn-default" type="button" onclick="Dishes.clearImage()">娓呯┖</button>' +
        '<div class="form-tip" id="dishImageStatus">' + statusText + '</div>' +
        '</div></div>';
};

Dishes.updateImagePreview = function(url) {
    const input = document.getElementById('fDishImage');
    const preview = document.getElementById('dishImagePreview');
    const status = document.getElementById('dishImageStatus');
    if (input) input.value = url || '';
    if (preview) {
        preview.innerHTML = url
            ? '<img class="upload-preview-image" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="鑿滃搧鍥剧墖">'
            : '<div class="upload-empty">涓婁紶鍚庡湪杩欓噷棰勮</div>';
    }
    if (status) status.textContent = url ? '宸蹭笂浼犲浘鐗?' : '鏈笂浼犲浘鐗?';
};

Object.assign(Rules, {
    async loadData() {
        const data = await API.get('/rule/list');
        const container = document.getElementById('ruleTable');
        if (!data || data.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>规则名称</th><th>保存时长(h)</th><th>最小重量(g)</th><th>温度范围(°C)</th><th>围栏半径(m)</th><th>默认</th><th>操作</th></tr></thead><tbody>';
        data.forEach(r => {
            const defaultBadge = r.isDefault === 1
                ? '<span class="badge badge-green">当前默认</span>'
                : '<span class="badge badge-gray">否</span>';
            html += '<tr><td>' + r.id + '</td><td>' + escapeHtml(r.ruleName || '-') + '</td>' +
                '<td>' + (r.keepHours || '-') + '</td><td>' + (r.minWeight || '-') + '</td>' +
                '<td>' + (r.temperatureMin || '-') + ' ~ ' + (r.temperatureMax || '-') + '</td>' +
                '<td>' + (r.fenceRadius || '-') + '</td><td>' + defaultBadge + '</td>' +
                '<td><button class="btn-link" onclick="Rules.showEdit(' + r.id + ')">编辑</button>' +
                '<button class="btn-link ' + (r.isDefault === 1 ? 'disabled' : '') + '" ' +
                (r.isDefault === 1 ? 'disabled' : 'onclick="Rules.setDefault(' + r.id + ')"') + '>' +
                (r.isDefault === 1 ? '已默认' : '设为默认') + '</button></td></tr>';
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },

    formHtml(rule) {
        const r = rule || {};
        const defaultTip = r.isDefault === 1
            ? '<div class="form-tip">当前规则已是默认规则，员工留样会优先按这条规则校验。</div>'
            : '<div class="form-tip">新增或编辑规则不会自动生效，需要在列表中点击“设为默认”后才会用于员工留样。</div>';
        return '<div class="form-group"><label>规则名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fRuleName" value="' + escapeHtml(r.ruleName || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>保存时长(小时)</label>' +
            '<input class="form-input full" id="fKeepHours" type="number" value="' + (r.keepHours || 48) + '"></div>' +
            '<div class="form-group"><label>最小留样重量(g)</label>' +
            '<input class="form-input full" id="fMinWeight" type="number" step="0.1" value="' + (r.minWeight || 125) + '"></div></div>' +
            '<div class="form-row"><div class="form-group"><label>最低温度(°C)</label>' +
            '<input class="form-input full" id="fTempMin" type="number" step="0.1" value="' + (r.temperatureMin || 0) + '"></div>' +
            '<div class="form-group"><label>最高温度(°C)</label>' +
            '<input class="form-input full" id="fTempMax" type="number" step="0.1" value="' + (r.temperatureMax || 10) + '"></div></div>' +
            '<div class="form-group"><label>围栏半径(米)</label>' +
            '<input class="form-input full" id="fFenceRadius" type="number" value="' + (r.fenceRadius || 200) + '"></div>' +
            defaultTip;
    },

    async save(id) {
        const ruleName = document.getElementById('fRuleName').value.trim();
        if (!ruleName) { Toast.error('请输入规则名称'); return; }

        const body = {
            ruleName,
            keepHours: parseInt(document.getElementById('fKeepHours').value, 10) || 48,
            minWeight: parseFloat(document.getElementById('fMinWeight').value) || 125,
            temperatureMin: parseFloat(document.getElementById('fTempMin').value) || 0,
            temperatureMax: parseFloat(document.getElementById('fTempMax').value) || 10,
            fenceRadius: parseInt(document.getElementById('fFenceRadius').value, 10) || 200
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/rule', body);
        } else {
            result = await API.post('/rule', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    },

    async setDefault(id) {
        if (!confirm('确定将这条规则设为默认规则吗？设置后员工留样会按这条规则校验。')) {
            return;
        }
        const result = await API.post('/rule/' + id + '/default', {});
        if (result && !result.__failed) {
            Toast.success('默认规则已更新');
            this.loadData();
        }
    }
});

function hasDisplayValue(value) {
    return value !== null && value !== undefined && value !== '';
}

function getInputNumberValue(id, fallback) {
    const element = document.getElementById(id);
    const rawValue = element ? String(element.value || '').trim() : '';
    if (!rawValue) return fallback;
    const parsed = Number(rawValue);
    return Number.isFinite(parsed) ? parsed : fallback;
}

function displayText(value) {
    return hasDisplayValue(value) ? escapeHtml(String(value)) : '-';
}

function displayNumber(value) {
    return hasDisplayValue(value) ? String(value) : '-';
}

function normalizeAssetUrl(url) {
    if (!url) return '';
    let value = String(url).trim().replace(/\\/g, '/');
    if (!value) return '';
    if (/^data:/i.test(value) || /^https?:\/\//i.test(value)) return value;
    if (!value.startsWith('/')) value = '/' + value;
    if (value.startsWith(API.BASE + '/upload/')) return encodeURI(value);
    if (value.startsWith('/api/upload/')) return encodeURI(value);
    if (value.startsWith('/api/uploads/')) return encodeURI(value.replace('/api/uploads/', '/api/upload/'));
    if (value.startsWith('/upload/')) return encodeURI(API.BASE + value);
    if (value.startsWith('/uploads/')) return encodeURI(API.BASE + value.replace(/^\/uploads\//, '/upload/'));
    return encodeURI(value);
}

function normalizeImageUrls(urls) {
    if (Array.isArray(urls)) return urls.filter(Boolean);
    if (!hasDisplayValue(urls)) return [];
    return String(urls)
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);
}

function renderImageThumb(url, alt) {
    if (!url) return '<div class="thumb-placeholder">暂无图片</div>';
    return '<div class="thumb-box"><img class="thumb-img" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="' + escapeHtml(alt || '图片') + '"></div>';
}

function renderImageGallery(urls, altPrefix, size) {
    const list = normalizeImageUrls(urls);
    if (list.length === 0) return '<span class="text-muted">-</span>';
    const boxSize = size || 120;
    return '<div style="display:flex;flex-wrap:wrap;gap:12px;">' + list.map((url, index) => (
        '<div class="thumb-box" style="width:' + boxSize + 'px;height:' + boxSize + 'px;">' +
            '<img class="thumb-img" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="' + escapeHtml((altPrefix || '图片') + (index + 1)) + '">' +
        '</div>'
    )).join('') + '</div>';
}

function renderDetailItem(label, valueHtml, fullWidth) {
    return '<div class="detail-item' + (fullWidth ? ' full-width' : '') + '">' +
        '<div class="detail-label">' + label + '</div>' +
        '<div class="detail-value">' + valueHtml + '</div>' +
        '</div>';
}

function renderTemperatureRange(min, max) {
    return displayNumber(min) + ' ~ ' + displayNumber(max);
}

function getFeedbackTypeText(type) {
    const map = {
        COMPLAINT: '投诉',
        SUGGESTION: '建议',
        PRAISE: '表扬'
    };
    return map[type] || type || '-';
}

function getFeedbackStatusHtml(status) {
    const map = {
        PENDING: '<span class="badge badge-orange">待处理</span>',
        PROCESSING: '<span class="badge badge-blue">处理中</span>',
        RESOLVED: '<span class="badge badge-green">已解决</span>',
        REJECTED: '<span class="badge badge-gray">已驳回</span>'
    };
    return map[status] || escapeHtml(status || '-');
}

Object.assign(Dashboard, {
    async loadData() {
        const [stats, feedbacks, users, recentData] = await Promise.all([
            API.get('/sample/statistics'),
            API.get('/feedback/list?pageNum=1&pageSize=1&status=PENDING'),
            API.get('/user/list?pageNum=1&pageSize=1'),
            API.get('/sample/list?pageNum=1&pageSize=5')
        ]);

        const el = id => document.getElementById(id);
        if (stats) {
            el('statTodayCount').textContent = stats.todayCount || 0;
            const rate = stats.coverageRate != null ? stats.coverageRate : 0;
            const coveredWindowCount = stats.coveredWindowCount || 0;
            const totalWindowCount = stats.totalWindowCount || 0;
            el('statCoverageRate').textContent = rate + '%';
            el('statCoverageRate').title = totalWindowCount > 0
                ? ('今日已留样窗口 ' + coveredWindowCount + ' / ' + totalWindowCount)
                : '暂无启用窗口';
            el('statExpiringCount').textContent = stats.expiringCount || 0;
            el('statExpiringCount').title = '24小时内到期且未销毁的留样数量';
            el('statAbnormalCount').textContent = stats.abnormalCount || 0;
            el('statAbnormalCount').title = '已标记异常或位置校验未通过的留样数量';
        }
        if (feedbacks) el('statFeedbacks').textContent = feedbacks.total || 0;
        if (users) el('statUsers').textContent = users.total || 0;

        if (stats) {
            this.renderBarChart('chartByDate', stats.countByDate || [], 'date', 'count', 'green');
            this.renderBarChart('chartByWindow', stats.countByWindow || [], 'windowName', 'count', 'blue');
            this.renderBarChart('chartByCategory', stats.countByCategory || [], 'category', 'count', 'orange');
        }

        const recentEl = document.getElementById('recentSamples');
        if (recentData && recentData.records && recentData.records.length > 0) {
            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
                '<th>留样编号</th><th>菜品名称</th><th>留样时间</th><th>状态</th></tr></thead><tbody>';
            recentData.records.forEach(r => {
                html += '<tr><td>' + escapeHtml(r.sampleNo) + '</td><td>' + escapeHtml(r.dishName) + '</td>' +
                    '<td>' + formatDate(r.sampleDate) + '</td><td>' + Samples.statusBadge(r.status) + '</td></tr>';
            });
            html += '</tbody></table></div>';
            recentEl.innerHTML = html;
        } else {
            recentEl.innerHTML = '<p class="text-center text-muted" style="padding:20px;">暂无留样记录</p>';
        }
    }
});

Object.assign(Dishes, {
    renderImagePicker(url) {
        const imageHtml = url
            ? '<img class="upload-preview-image" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="菜品图片">'
            : '<div class="upload-empty">上传后在这里预览</div>';
        const statusText = url ? '已上传图片' : '未上传图片';
        return '<div class="image-uploader">' +
            '<input type="hidden" id="fDishImage" value="' + escapeHtml(url || '') + '">' +
            '<div class="upload-preview" id="dishImagePreview">' + imageHtml + '</div>' +
            '<div class="upload-actions">' +
            '<label class="btn btn-default file-btn">上传图片<input type="file" accept="image/*" onchange="Dishes.onImageSelected(event)"></label>' +
            '<button class="btn btn-default" type="button" onclick="Dishes.clearImage()">清空</button>' +
            '<div class="form-tip" id="dishImageStatus">' + statusText + '</div>' +
            '</div></div>';
    },

    updateImagePreview(url) {
        const input = document.getElementById('fDishImage');
        const preview = document.getElementById('dishImagePreview');
        const status = document.getElementById('dishImageStatus');
        if (input) input.value = url || '';
        if (preview) {
            preview.innerHTML = url
                ? '<img class="upload-preview-image" src="' + escapeHtml(normalizeAssetUrl(url)) + '" alt="菜品图片">'
                : '<div class="upload-empty">上传后在这里预览</div>';
        }
        if (status) status.textContent = url ? '已上传图片' : '未上传图片';
    }
});

Object.assign(Samples, {
    async loadData() {
        let url = '/sample/list?pageNum=' + this.page + '&pageSize=10';
        if (this.startDate) url += '&startDate=' + this.startDate;
        if (this.endDate) url += '&endDate=' + this.endDate;
        if (this.windowId) url += '&windowId=' + this.windowId;
        if (this.status) url += '&status=' + this.status;
        const data = await API.get(url);
        const container = document.getElementById('sampleTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>留样编号</th><th>菜品</th><th>留样时间</th><th>重量(g)</th><th>温度(°C)</th><th>过期时间</th><th>状态</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(r => {
            html += '<tr><td>' + escapeHtml(r.sampleNo) + '</td><td>' + escapeHtml(r.dishName || '-') + '</td>' +
                '<td>' + formatDate(r.sampleDate) + '</td><td>' + displayNumber(r.weight) + '</td>' +
                '<td>' + displayNumber(r.temperature) + '</td>' +
                '<td>' + formatDate(r.expireTime) + '</td>' +
                '<td>' + this.statusBadge(r.status) + '</td>' +
                '<td><button class="btn-link" onclick="Samples.showDetail(' + r.id + ')">详情</button></td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Samples.goPage');
        container.innerHTML = html;
    },

    async showDetail(id) {
        if (this.windowList.length === 0) {
            const wl = await API.get('/window/list');
            this.windowList = wl || [];
        }
        const record = await API.get('/sample/detail/' + id);
        if (!record || record.__failed) {
            Toast.error('获取详情失败');
            return;
        }
        let qrCode = record.qrCode || '';
        if (!hasDisplayValue(qrCode) && hasDisplayValue(record.sampleNo)) {
            const generatedQrCode = await API.get('/sample/qrcode/' + encodeURIComponent(record.sampleNo));
            if (generatedQrCode && !generatedQrCode.__failed) {
                qrCode = generatedQrCode;
            }
        }
        const windowMap = {};
        this.windowList.forEach(w => {
            windowMap[w.id] = w.canteenName + '-' + w.name;
        });
        const locationText = hasDisplayValue(record.longitude) || hasDisplayValue(record.latitude)
            ? escapeHtml((hasDisplayValue(record.longitude) ? record.longitude : '-') + ' / ' + (hasDisplayValue(record.latitude) ? record.latitude : '-'))
            : '-';
        const body = '<div class="detail-grid">' +
            renderDetailItem('留样编号', displayText(record.sampleNo)) +
            renderDetailItem('批次号', displayText(record.batchNo)) +
            renderDetailItem('菜品名称', displayText(record.dishName)) +
            renderDetailItem('所属窗口', displayText(windowMap[record.windowId] || record.windowName || record.windowId)) +
            renderDetailItem('留样时间', displayText(formatDate(record.sampleDate))) +
            renderDetailItem('过期时间', displayText(formatDate(record.expireTime))) +
            renderDetailItem('重量(g)', displayNumber(record.weight)) +
            renderDetailItem('温度(°C)', displayNumber(record.temperature)) +
            renderDetailItem('留样人', displayText(record.staffName)) +
            renderDetailItem('状态', this.statusBadge(record.status)) +
            renderDetailItem('经纬度', locationText) +
            renderDetailItem('备注', displayText(record.remark), true) +
            renderDetailItem('留样照片', record.imageUrl ? renderImageGallery([record.imageUrl], '留样照片', 160) : '<span class="text-muted">-</span>', true) +
            renderDetailItem('二维码', qrCode ? renderImageGallery([qrCode], '二维码', 160) : '<span class="text-muted">-</span>', true) +
            '</div>';
        showLargeModal('留样详情 - ' + (record.sampleNo || ''), body, '<button class="btn btn-default" onclick="closeModal()">关闭</button>');
    }
});

Object.assign(Feedbacks, {
    async loadData() {
        let url = '/feedback/list?pageNum=' + this.page + '&pageSize=10';
        if (this.status) url += '&status=' + this.status;
        const data = await API.get(url);
        const container = document.getElementById('fbTable');
        if (!data || !data.records) {
            container.innerHTML = '<p class="text-center text-muted">加载失败</p>';
            return;
        }

        if (data.records.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="7">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>用户</th><th>类型</th><th>内容</th><th>状态</th><th>时间</th><th>操作</th></tr></thead><tbody>';
        data.records.forEach(f => {
            const contentShort = f.content && f.content.length > 30 ? f.content.substring(0, 30) + '...' : f.content;
            html += '<tr><td>' + f.id + '</td><td>' + escapeHtml(f.userName || '-') + '</td>' +
                '<td>' + escapeHtml(getFeedbackTypeText(f.type)) + '</td>' +
                '<td>' + escapeHtml(contentShort || '-') + '</td>' +
                '<td>' + getFeedbackStatusHtml(f.status) + '</td>' +
                '<td>' + formatDate(f.createTime) + '</td>' +
                '<td><button class="btn-link" onclick="Feedbacks.showDetail(' + f.id + ')">查看</button>' +
                (f.status === 'PENDING' || f.status === 'PROCESSING' ? '<button class="btn-link" onclick="Feedbacks.showHandle(' + f.id + ')">处理</button>' : '') +
                '</td></tr>';
        });
        html += '</tbody></table></div>';
        html += renderPagination(data.current, data.total, data.pages, 'Feedbacks.goPage');
        container.innerHTML = html;
    },

    async showDetail(id) {
        const feedback = await API.get('/feedback/' + id);
        if (!feedback || feedback.__failed) {
            Toast.error('获取详情失败');
            return;
        }
        let sampleRecord = null;
        if (hasDisplayValue(feedback.sampleId)) {
            sampleRecord = await API.get('/sample/detail/' + feedback.sampleId);
            if (sampleRecord && sampleRecord.__failed) sampleRecord = null;
        }
        const locationText = hasDisplayValue(feedback.longitude) || hasDisplayValue(feedback.latitude)
            ? escapeHtml((hasDisplayValue(feedback.longitude) ? feedback.longitude : '-') + ' / ' + (hasDisplayValue(feedback.latitude) ? feedback.latitude : '-'))
            : '-';
        const body = '<div class="detail-grid">' +
            renderDetailItem('反馈用户', displayText(feedback.userName)) +
            renderDetailItem('反馈类型', escapeHtml(getFeedbackTypeText(feedback.type))) +
            renderDetailItem('处理状态', getFeedbackStatusHtml(feedback.status)) +
            renderDetailItem('反馈时间', displayText(formatDate(feedback.createTime))) +
            renderDetailItem('食堂窗口', displayText(feedback.windowName || feedback.windowId)) +
            renderDetailItem('关联菜品', displayText(feedback.dishName || feedback.dishId)) +
            renderDetailItem('关联留样', displayText(sampleRecord ? (sampleRecord.sampleNo || feedback.sampleId) : feedback.sampleId)) +
            renderDetailItem('提交位置', locationText) +
            renderDetailItem('反馈内容', displayText(feedback.content), true) +
            renderDetailItem('用户图片', renderImageGallery(feedback.images, '反馈图片'), true) +
            (feedback.reply ? renderDetailItem('处理回复', displayText(feedback.reply), true) : '') +
            (feedback.handleTime ? renderDetailItem('处理时间', displayText(formatDate(feedback.handleTime))) : '') +
            '</div>';
        showLargeModal('反馈详情 #' + feedback.id, body, '<button class="btn btn-default" onclick="closeModal()">关闭</button>');
    }
});

Object.assign(Rules, {
    async loadData() {
        const data = await API.get('/rule/list');
        const container = document.getElementById('ruleTable');
        if (!data || data.length === 0) {
            container.innerHTML = '<table class="data-table"><tbody><tr><td class="table-empty" colspan="8">暂无数据</td></tr></tbody></table>';
            return;
        }

        let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
            '<th>ID</th><th>规则名称</th><th>保存时长(h)</th><th>最小重量(g)</th><th>温度范围(°C)</th><th>围栏半径(m)</th><th>默认</th><th>操作</th></tr></thead><tbody>';
        data.forEach(r => {
            const defaultBadge = r.isDefault === 1
                ? '<span class="badge badge-green">当前默认</span>'
                : '<span class="badge badge-gray">否</span>';
            html += '<tr><td>' + r.id + '</td><td>' + escapeHtml(r.ruleName || '-') + '</td>' +
                '<td>' + displayNumber(r.keepHours) + '</td><td>' + displayNumber(r.minWeight) + '</td>' +
                '<td>' + renderTemperatureRange(r.temperatureMin, r.temperatureMax) + '</td>' +
                '<td>' + displayNumber(r.fenceRadius) + '</td><td>' + defaultBadge + '</td>' +
                '<td><button class="btn-link" onclick="Rules.showEdit(' + r.id + ')">编辑</button>' +
                '<button class="btn-link ' + (r.isDefault === 1 ? 'disabled' : '') + '" ' +
                (r.isDefault === 1 ? 'disabled' : 'onclick="Rules.setDefault(' + r.id + ')"') + '>' +
                (r.isDefault === 1 ? '已默认' : '设为默认') + '</button></td></tr>';
        });
        html += '</tbody></table></div>';
        container.innerHTML = html;
    },

    formHtml(rule) {
        const r = rule || {};
        const defaultTip = r.isDefault === 1
            ? '<div class="form-tip">当前规则已是默认规则，员工留样会按这条规则校验。</div>'
            : '<div class="form-tip">新增或编辑规则不会自动生效，需要在列表中点击“设为默认”后才会用于员工留样。</div>';
        return '<div class="form-group"><label>规则名称 <span class="required">*</span></label>' +
            '<input class="form-input full" id="fRuleName" value="' + escapeHtml(r.ruleName || '') + '"></div>' +
            '<div class="form-row"><div class="form-group"><label>保存时长(小时)</label>' +
            '<input class="form-input full" id="fKeepHours" type="number" value="' + escapeHtml(String(hasDisplayValue(r.keepHours) ? r.keepHours : 48)) + '"></div>' +
            '<div class="form-group"><label>最小留样重量(g)</label>' +
            '<input class="form-input full" id="fMinWeight" type="number" step="0.1" value="' + escapeHtml(String(hasDisplayValue(r.minWeight) ? r.minWeight : 125)) + '"></div></div>' +
            '<div class="form-row"><div class="form-group"><label>最低温度(°C)</label>' +
            '<input class="form-input full" id="fTempMin" type="number" step="0.1" value="' + escapeHtml(String(hasDisplayValue(r.temperatureMin) ? r.temperatureMin : 0)) + '"></div>' +
            '<div class="form-group"><label>最高温度(°C)</label>' +
            '<input class="form-input full" id="fTempMax" type="number" step="0.1" value="' + escapeHtml(String(hasDisplayValue(r.temperatureMax) ? r.temperatureMax : 10)) + '"></div></div>' +
            '<div class="form-group"><label>围栏半径(m)</label>' +
            '<input class="form-input full" id="fFenceRadius" type="number" value="' + escapeHtml(String(hasDisplayValue(r.fenceRadius) ? r.fenceRadius : 200)) + '"></div>' +
            defaultTip;
    },

    async save(id) {
        const ruleName = document.getElementById('fRuleName').value.trim();
        if (!ruleName) {
            Toast.error('请输入规则名称');
            return;
        }

        const body = {
            ruleName,
            keepHours: getInputNumberValue('fKeepHours', 48),
            minWeight: getInputNumberValue('fMinWeight', 125),
            temperatureMin: getInputNumberValue('fTempMin', 0),
            temperatureMax: getInputNumberValue('fTempMax', 10),
            fenceRadius: getInputNumberValue('fFenceRadius', 200)
        };

        let result;
        if (id) {
            body.id = id;
            result = await API.put('/rule', body);
        } else {
            result = await API.post('/rule', body);
        }

        if (result && !result.__failed) {
            Toast.success(id ? '更新成功' : '创建成功');
            closeModal();
            this.loadData();
        }
    }
});

// ==================== Boot ====================
document.addEventListener('DOMContentLoaded', () => App.init());
