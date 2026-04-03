(function () {
    function pad(value) {
        return String(value).padStart(2, '0');
    }

    function toDateTimeLocalValue(value) {
        if (!value) return '';
        const date = new Date(value);
        if (isNaN(date.getTime())) return '';
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
            'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
    }

    function toDateTimeString(value) {
        if (!value) return null;
        return value.replace('T', ' ') + ':00';
    }

    function fileList(urls) {
        return normalizeImageUrls(urls || '');
    }

    function renderFileLinks(urls, removeHandlerName) {
        const list = fileList(urls);
        if (!list.length) {
            return '<div class="text-muted">暂无文件</div>';
        }
        return '<div style="display:flex;flex-wrap:wrap;gap:8px;">' + list.map((url, index) => {
            const href = normalizeAssetUrl(url);
            return '<span class="badge badge-blue" style="display:inline-flex;align-items:center;gap:6px;">' +
                '<a href="' + escapeHtml(href) + '" target="_blank" style="color:#fff;text-decoration:none;">文件' + (index + 1) + '</a>' +
                (removeHandlerName ? '<button type="button" onclick="' + removeHandlerName + '(' + index + ')" style="border:0;background:none;color:#fff;cursor:pointer;">&times;</button>' : '') +
                '</span>';
        }).join('') + '</div>';
    }

    function getAlertTypeText(type) {
        return {
            SAMPLE_TIMEOUT: '留样超时',
            DESTROY_TIMEOUT: '销毁超时',
            FEEDBACK_CLUSTER: '投诉聚集'
        }[type] || type || '-';
    }

    function getAlertLevelBadge(level) {
        const map = {
            HIGH: '<span class="badge badge-red">高</span>',
            WARNING: '<span class="badge badge-orange">中</span>',
            INFO: '<span class="badge badge-blue">低</span>'
        };
        return map[level] || '<span class="badge badge-gray">' + escapeHtml(level || '-') + '</span>';
    }

    function getAlertStatusBadge(status) {
        const map = {
            PENDING: '<span class="badge badge-orange">待处理</span>',
            PROCESSING: '<span class="badge badge-blue">处理中</span>',
            RESOLVED: '<span class="badge badge-green">已解决</span>',
            IGNORED: '<span class="badge badge-gray">已忽略</span>'
        };
        return map[status] || '<span class="badge badge-gray">' + escapeHtml(status || '-') + '</span>';
    }

    function renderEmpty(text) {
        return '<div class="text-center text-muted" style="padding:24px;">' + escapeHtml(text || '暂无数据') + '</div>';
    }

    function pickById(list, id) {
        return (list || []).find(item => String(item.id) === String(id)) || null;
    }

    function buildSearchParams(params) {
        return Object.keys(params).filter(key => params[key] !== '' && params[key] !== null && params[key] !== undefined)
            .map(key => key + '=' + encodeURIComponent(params[key]))
            .join('&');
    }

    Object.assign(App, {
        showApp() {
            document.getElementById('loginOverlay').classList.add('hidden');
            document.getElementById('appContainer').classList.remove('hidden');

            const user = API.getUser();
            if (user) {
                document.getElementById('headerUser').textContent = user.realName || user.username || '管理员';
            }
            this.fetchUserInfo();

            document.getElementById('sidebarNav').addEventListener('click', function (e) {
                const item = e.target.closest('.nav-item');
                if (item && item.dataset.route) {
                    Router.navigate(item.dataset.route);
                }
            });

            Router.routes = {};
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
            if (window.Boms && typeof Boms.render === 'function') {
                Router.register('boms', () => Boms.render());
            }
            Router.register('productions', () => Productions.render());
            Router.register('alerts', () => Alerts.render());
            Router.register('trace', () => Traceability.render());
            Router.register('traceability', () => Traceability.render());

            Router.init();
        }
    });

    Object.assign(Dashboard, {
        render() {
            const content = document.getElementById('mainContent');
            content.innerHTML =
                '<div class="stats-grid">' +
                    '<div class="stat-card green" style="cursor:pointer;" onclick="Router.navigate(\'samples\')"><div class="stat-icon">&#9874;</div><div class="stat-title">今日留样数</div><div class="stat-value" id="statTodayCount">--</div></div>' +
                    '<div class="stat-card blue" style="cursor:pointer;" onclick="Router.navigate(\'samples\')"><div class="stat-icon">&#9733;</div><div class="stat-title">留样覆盖率</div><div class="stat-value" id="statCoverageRate">--</div></div>' +
                    '<div class="stat-card orange" style="cursor:pointer;" onclick="Alerts.openFilter(\'SAMPLE_TIMEOUT\')"><div class="stat-icon">&#9888;</div><div class="stat-title">到期预警</div><div class="stat-value" id="statExpiringCount">--</div></div>' +
                    '<div class="stat-card red" style="cursor:pointer;" onclick="Samples.openAbnormal()"><div class="stat-icon">&#10006;</div><div class="stat-title">异常留样</div><div class="stat-value" id="statAbnormalCount">--</div></div>' +
                    '<div class="stat-card purple" style="cursor:pointer;" onclick="Feedbacks.openPending()"><div class="stat-icon">&#9993;</div><div class="stat-title">待处理反馈</div><div class="stat-value" id="statFeedbacks">--</div></div>' +
                    '<div class="stat-card blue" style="cursor:pointer;" onclick="Alerts.openFilter(\'DESTROY_TIMEOUT\')"><div class="stat-icon">&#9788;</div><div class="stat-title">销毁超时</div><div class="stat-value" id="statDestroyTimeoutCount">--</div></div>' +
                '</div>' +
                '<div class="panel"><div class="panel-header"><span class="panel-title">主动预警</span><button class="btn btn-default" onclick="Alerts.refreshNow()">刷新预警</button></div><div id="dashboardAlerts">' + renderLoading() + '</div></div>' +
                '<div class="chart-container"><div class="chart-title">近7日留样趋势</div><div id="chartByDate">' + renderLoading() + '</div></div>' +
                '<div class="charts-row">' +
                    '<div class="chart-container"><div class="chart-title">各窗口留样统计</div><div id="chartByWindow">' + renderLoading() + '</div></div>' +
                    '<div class="chart-container"><div class="chart-title">菜品分类分布</div><div id="chartByCategory">' + renderLoading() + '</div></div>' +
                '</div>' +
                '<div class="panel"><div class="panel-header"><span class="panel-title">最近留样记录</span></div><div id="recentSamples">' + renderLoading() + '</div></div>';
            this.loadData();
        },

        async loadData() {
            const [stats, feedbacks, recentData, alertSummary] = await Promise.all([
                API.get('/sample/statistics'),
                API.get('/feedback/list?pageNum=1&pageSize=1&status=PENDING'),
                API.get('/sample/list?pageNum=1&pageSize=5'),
                API.get('/alert/summary')
            ]);

            const el = id => document.getElementById(id);
            if (stats) {
                el('statTodayCount').textContent = stats.todayCount || 0;
                el('statCoverageRate').textContent = (stats.coverageRate != null ? stats.coverageRate : 0) + '%';
                el('statExpiringCount').textContent = stats.expiringCount || 0;
                el('statAbnormalCount').textContent = stats.abnormalCount || 0;
                this.renderBarChart('chartByDate', stats.countByDate || [], 'date', 'count', 'green');
                this.renderBarChart('chartByWindow', stats.countByWindow || [], 'windowName', 'count', 'blue');
                this.renderBarChart('chartByCategory', stats.countByCategory || [], 'category', 'count', 'orange');
            }
            el('statFeedbacks').textContent = feedbacks ? (feedbacks.total || 0) : 0;
            el('statDestroyTimeoutCount').textContent = alertSummary ? (alertSummary.destroyTimeoutCount || 0) : 0;

            const alertContainer = document.getElementById('dashboardAlerts');
            const latestAlerts = alertSummary && alertSummary.latestAlerts ? alertSummary.latestAlerts : [];
            if (!latestAlerts.length) {
                alertContainer.innerHTML = renderEmpty('当前没有待处理预警');
            } else {
                let html = '<div class="table-wrapper"><table class="data-table"><thead><tr><th>类型</th><th>标题</th><th>对象</th><th>时间</th><th>操作</th></tr></thead><tbody>';
                latestAlerts.forEach(item => {
                    html += '<tr><td>' + escapeHtml(getAlertTypeText(item.alertType)) + '</td><td>' + escapeHtml(item.title || '-') + '</td>' +
                        '<td>' + escapeHtml(item.relatedNo || '-') + '</td><td>' + formatDate(item.lastTriggerTime) + '</td>' +
                        '<td><button class="btn-link" onclick="Alerts.jumpByRecord(' + item.id + ', \'' + escapeHtml(item.alertType || '') + '\', \'' + escapeHtml(item.relatedNo || '') + '\')">去处理</button></td></tr>';
                });
                html += '</tbody></table></div>';
                alertContainer.innerHTML = html;
            }

            const recentEl = document.getElementById('recentSamples');
            if (recentData && recentData.records && recentData.records.length > 0) {
                let html = '<div class="table-wrapper"><table class="data-table"><thead><tr><th>留样编号</th><th>菜品</th><th>成品批次</th><th>留样时间</th><th>状态</th></tr></thead><tbody>';
                recentData.records.forEach(r => {
                    html += '<tr><td>' + escapeHtml(r.sampleNo || '-') + '</td><td>' + escapeHtml(r.dishName || '-') + '</td>' +
                        '<td>' + escapeHtml(r.finishedBatchNo || '-') + '</td><td>' + formatDate(r.sampleDate) + '</td><td>' + Samples.statusBadge(r.status) + '</td></tr>';
                });
                html += '</tbody></table></div>';
                recentEl.innerHTML = html;
            } else {
                recentEl.innerHTML = renderEmpty('暂无留样记录');
            }
        }
    });

    Object.assign(Samples, {
        openAbnormal() {
            this.status = 'ABNORMAL';
            this.page = 1;
            Router.navigate('samples');
        }
    });

    Object.assign(Feedbacks, {
        openPending() {
            this.status = 'PENDING';
            this.page = 1;
            Router.navigate('feedbacks');
        }
    });

    Object.assign(Batches, {
        page: 1,

        async render() {
            document.getElementById('mainContent').innerHTML =
                '<div class="page-header"><h2>批次管理</h2><button class="btn btn-primary" onclick="Batches.showAdd()">新增批次</button></div>' +
                '<div id="batchesContent">' + renderLoading() + '</div>';
            this.loadData();
        },

        async loadData() {
            const data = await API.get('/batch/list?pageNum=' + this.page + '&pageSize=10');
            if (!data || data.__failed) return;
            const list = data.records || [];
            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr><th>批次号</th><th>原料名称</th><th>供应商</th><th>联系方式</th><th>检验结果</th><th>证照</th><th>数量</th><th>状态</th><th>操作</th></tr></thead><tbody>';
            if (!list.length) {
                html += '<tr><td colspan="9" class="table-empty">暂无数据</td></tr>';
            }
            list.forEach(item => {
                html += '<tr><td>' + escapeHtml(item.batchNo || '-') + '</td><td>' + escapeHtml(item.name || '-') + '</td>' +
                    '<td>' + escapeHtml(item.supplier || '-') + '</td><td>' + escapeHtml(item.supplierContact || '-') + '</td>' +
                    '<td>' + escapeHtml(item.inspectionResult || '-') + '</td>' +
                    '<td>' + (fileList(item.qualificationFiles).length ? ('<span class="badge badge-blue">' + fileList(item.qualificationFiles).length + '个</span>') : '-') + '</td>' +
                    '<td>' + escapeHtml((item.quantity || '-') + (item.unit ? (' ' + item.unit) : '')) + '</td>' +
                    '<td>' + (item.status === 1 ? '<span class="badge badge-green">启用</span>' : '<span class="badge badge-gray">停用</span>') + '</td>' +
                    '<td><button class="btn-link" onclick="Batches.showEdit(' + item.id + ')">编辑</button></td></tr>';
            });
            html += '</tbody></table></div>' + renderPagination(data.current || this.page, data.total || 0, data.pages || 1, 'Batches.goPage');
            document.getElementById('batchesContent').innerHTML = html;
        },

        formHtml(item) {
            const record = item || {};
            const productionDate = record.productionDate && String(record.productionDate).substring ? String(record.productionDate).substring(0, 10) : '';
            const expiryDate = record.expiryDate && String(record.expiryDate).substring ? String(record.expiryDate).substring(0, 10) : '';
            return '<div class="form-group"><label>批次号</label><input class="form-input full" id="m_batchNo" value="' + escapeHtml(record.batchNo || '') + '"></div>' +
                '<div class="form-group"><label>原料名称</label><input class="form-input full" id="m_name" value="' + escapeHtml(record.name || '') + '"></div>' +
                '<div class="form-row"><div class="form-group"><label>供应商</label><input class="form-input full" id="m_supplier" value="' + escapeHtml(record.supplier || '') + '"></div>' +
                '<div class="form-group"><label>联系方式</label><input class="form-input full" id="m_supplierContact" value="' + escapeHtml(record.supplierContact || '') + '"></div></div>' +
                '<div class="form-row"><div class="form-group"><label>生产日期</label><input class="form-input full" id="m_productionDate" type="date" value="' + escapeHtml(productionDate) + '"></div>' +
                '<div class="form-group"><label>有效期至</label><input class="form-input full" id="m_expiryDate" type="date" value="' + escapeHtml(expiryDate) + '"></div></div>' +
                '<div class="form-row"><div class="form-group"><label>数量</label><input class="form-input full" id="m_quantity" type="number" value="' + escapeHtml(record.quantity || '') + '"></div>' +
                '<div class="form-group"><label>单位</label><input class="form-input full" id="m_unit" value="' + escapeHtml(record.unit || '') + '"></div></div>' +
                '<div class="form-group"><label>检验结果</label><input class="form-input full" id="m_inspectionResult" value="' + escapeHtml(record.inspectionResult || '') + '" placeholder="如：合格 / 待检 / 不合格"></div>' +
                '<div class="form-group"><label>资质证照</label><input type="hidden" id="m_qualificationFiles" value="' + escapeHtml(record.qualificationFiles || '') + '">' +
                '<div id="batchQualificationPreview">' + renderFileLinks(record.qualificationFiles, 'Batches.removeQualification') + '</div>' +
                '<div style="margin-top:8px;"><label class="btn btn-default file-btn">上传文件<input type="file" multiple onchange="Batches.onQualificationSelected(event)"></label></div></div>' +
                (record.id ? '<div class="form-group"><label>状态</label><select class="form-input full" id="m_status"><option value="1"' + (record.status === 1 ? ' selected' : '') + '>启用</option><option value="0"' + (record.status === 0 ? ' selected' : '') + '>停用</option></select></div>' : '');
        },

        showAdd() {
            const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button><button class="btn btn-primary" onclick="Batches.save()">保存</button>';
            showLargeModal('新增批次', this.formHtml(), footer);
        },

        async showEdit(id) {
            const pageData = await API.get('/batch/list?pageNum=1&pageSize=200');
            if (!pageData || pageData.__failed) return;
            const item = (pageData.records || []).find(row => row.id === id);
            if (!item) return;
            const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button><button class="btn btn-primary" onclick="Batches.save(' + id + ')">保存</button>';
            showLargeModal('编辑批次', this.formHtml(item), footer);
        },

        async onQualificationSelected(event) {
            const files = Array.from((event.target && event.target.files) || []);
            if (!files.length) return;
            Toast.warning('正在上传证照文件...');
            const hidden = document.getElementById('m_qualificationFiles');
            const current = fileList(hidden ? hidden.value : '');
            for (const file of files) {
                const url = await API.upload(file);
                if (url && !url.__failed) current.push(url);
            }
            this.updateQualificationPreview(current.join(','));
            Toast.success('上传完成');
            event.target.value = '';
        },

        removeQualification(index) {
            const hidden = document.getElementById('m_qualificationFiles');
            const current = fileList(hidden ? hidden.value : '');
            current.splice(index, 1);
            this.updateQualificationPreview(current.join(','));
        },

        updateQualificationPreview(value) {
            const hidden = document.getElementById('m_qualificationFiles');
            const preview = document.getElementById('batchQualificationPreview');
            if (hidden) hidden.value = value || '';
            if (preview) preview.innerHTML = renderFileLinks(value, 'Batches.removeQualification');
        },

        async save(id) {
            const body = {
                batchNo: document.getElementById('m_batchNo').value.trim(),
                name: document.getElementById('m_name').value.trim(),
                supplier: document.getElementById('m_supplier').value.trim(),
                supplierContact: document.getElementById('m_supplierContact').value.trim(),
                productionDate: document.getElementById('m_productionDate').value || null,
                expiryDate: document.getElementById('m_expiryDate').value || null,
                quantity: document.getElementById('m_quantity').value || null,
                unit: document.getElementById('m_unit').value.trim(),
                inspectionResult: document.getElementById('m_inspectionResult').value.trim(),
                qualificationFiles: document.getElementById('m_qualificationFiles').value || ''
            };
            if (!body.batchNo || !body.name) {
                Toast.error('批次号和原料名称不能为空');
                return;
            }
            if (id) {
                body.id = id;
                body.status = Number(document.getElementById('m_status').value || 1);
            }
            const result = id ? await API.put('/batch', body) : await API.post('/batch', body);
            if (result && !result.__failed) {
                Toast.success(id ? '更新成功' : '创建成功');
                closeModal();
                this.loadData();
            }
        }
    });

    const Productions = {
        page: 1,
        keyword: '',
        windowId: '',
        refs: null,

        async ensureRefs() {
            if (this.refs) return this.refs;
            const [windows, dishes, batches] = await Promise.all([
                API.get('/window/list'),
                API.get('/dish/all'),
                API.get('/batch/all')
            ]);
            this.refs = {
                windows: windows || [],
                dishes: dishes || [],
                batches: batches || []
            };
            return this.refs;
        },

        async render(page) {
            this.page = page || this.page || 1;
            await this.ensureRefs();
            document.getElementById('mainContent').innerHTML =
                '<div class="panel"><div class="panel-header"><span class="panel-title">菜品制作记录</span><button class="btn btn-primary" onclick="Productions.showAdd()">新增制作记录</button></div>' +
                '<div class="toolbar"><input class="form-input" id="productionKeyword" placeholder="制作编号 / 成品批次 / 菜品 / 制作人员" value="' + escapeHtml(this.keyword || '') + '">' +
                '<select class="form-select" id="productionWindow"><option value="">全部窗口</option>' +
                this.refs.windows.map(item => '<option value="' + item.id + '"' + (String(this.windowId) === String(item.id) ? ' selected' : '') + '>' + escapeHtml(item.name || '-') + '</option>').join('') +
                '</select><button class="btn btn-default" onclick="Productions.search()">筛选</button></div>' +
                '<div id="productionTable">' + renderLoading() + '</div></div>';
            this.loadData();
        },

        async loadData() {
            const params = buildSearchParams({
                pageNum: this.page,
                pageSize: 10,
                keyword: this.keyword,
                windowId: this.windowId
            });
            const data = await API.get('/production/list?' + params);
            const list = data && data.records ? data.records : [];
            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr><th>制作编号</th><th>成品批次</th><th>菜品</th><th>窗口</th><th>制作人员</th><th>制作时间</th><th>操作</th></tr></thead><tbody>';
            if (!list.length) {
                html += '<tr><td colspan="7" class="table-empty">暂无制作记录</td></tr>';
            }
            list.forEach(item => {
                html += '<tr><td>' + escapeHtml(item.productionNo || '-') + '</td><td>' + escapeHtml(item.finishedBatchNo || '-') + '</td>' +
                    '<td>' + escapeHtml(item.dishName || '-') + '</td><td>' + escapeHtml(item.windowName || '-') + '</td>' +
                    '<td>' + escapeHtml(item.producerName || '-') + '</td><td>' + formatDate(item.productionTime) + '</td>' +
                    '<td><button class="btn-link" onclick="Productions.showDetail(' + item.id + ')">详情</button>' +
                    '<button class="btn-link" onclick="Productions.showEdit(' + item.id + ')">编辑</button>' +
                    '<button class="btn-link" onclick="Traceability.openQuick(\'FINISHED_BATCH_NO\', \'' + escapeHtml(item.finishedBatchNo || '') + '\')">追溯</button></td></tr>';
            });
            html += '</tbody></table></div>' + renderPagination(data.current || this.page, data.total || 0, data.pages || 1, 'Productions.goPage');
            document.getElementById('productionTable').innerHTML = html;
        },

        goPage(page) {
            this.page = page;
            this.loadData();
        },

        search() {
            this.keyword = document.getElementById('productionKeyword').value.trim();
            this.windowId = document.getElementById('productionWindow').value;
            this.page = 1;
            this.loadData();
        },

        ingredientRowHtml(item) {
            const row = item || {};
            const options = (this.refs.batches || []).map(batch =>
                '<option value="' + batch.id + '"' + (String(row.batchId) === String(batch.id) ? ' selected' : '') + '>' +
                escapeHtml((batch.batchNo || '-') + ' / ' + (batch.name || '-')) + '</option>'
            ).join('');
            return '<div class="ingredient-row" style="display:grid;grid-template-columns:2fr 1fr 1fr 1.5fr auto;gap:10px;margin-bottom:10px;">' +
                '<select class="form-input ingredient-batch"><option value="">选择原料批次</option>' + options + '</select>' +
                '<input class="form-input ingredient-quantity" placeholder="用量" value="' + escapeHtml(row.quantity || '') + '">' +
                '<input class="form-input ingredient-unit" placeholder="单位" value="' + escapeHtml(row.unit || '') + '">' +
                '<input class="form-input ingredient-note" placeholder="备注" value="' + escapeHtml(row.note || '') + '">' +
                '<button class="btn btn-default" type="button" onclick="Productions.removeIngredientRow(this)">移除</button></div>';
        },

        formHtml(item) {
            const record = item || {};
            const windowOptions = (this.refs.windows || []).map(window =>
                '<option value="' + window.id + '"' + (String(record.windowId) === String(window.id) ? ' selected' : '') + '>' + escapeHtml(window.name || '-') + '</option>'
            ).join('');
            const dishOptions = (this.refs.dishes || []).map(dish =>
                '<option value="' + dish.id + '"' + (String(record.dishId) === String(dish.id) ? ' selected' : '') + '>' + escapeHtml(dish.name || '-') + '</option>'
            ).join('');
            const ingredients = record.ingredients && record.ingredients.length ? record.ingredients : [{}];
            return '<div class="form-row"><div class="form-group"><label>窗口</label><select class="form-input full" id="p_windowId"><option value="">请选择</option>' + windowOptions + '</select></div>' +
                '<div class="form-group"><label>菜品</label><select class="form-input full" id="p_dishId"><option value="">请选择</option>' + dishOptions + '</select></div></div>' +
                '<div class="form-row"><div class="form-group"><label>制作人员</label><input class="form-input full" id="p_producerName" value="' + escapeHtml(record.producerName || '') + '"></div>' +
                '<div class="form-group"><label>成品批次号</label><input class="form-input full" id="p_finishedBatchNo" value="' + escapeHtml(record.finishedBatchNo || '') + '"></div></div>' +
                '<div class="form-row"><div class="form-group"><label>制作时间</label><input class="form-input full" id="p_productionTime" type="datetime-local" value="' + escapeHtml(toDateTimeLocalValue(record.productionTime) || toDateTimeLocalValue(new Date())) + '"></div>' +
                '<div class="form-group"><label>成品数量</label><input class="form-input full" id="p_finishedQuantity" type="number" value="' + escapeHtml(record.finishedQuantity || '') + '"></div>' +
                '<div class="form-group"><label>单位</label><input class="form-input full" id="p_unit" value="' + escapeHtml(record.unit || '') + '"></div></div>' +
                '<div class="form-group"><label>备注</label><textarea class="form-textarea full" id="p_note">' + escapeHtml(record.note || '') + '</textarea></div>' +
                '<div class="form-group"><label>原料列表</label><div id="productionIngredientRows">' + ingredients.map(row => this.ingredientRowHtml(row)).join('') +
                '</div><button class="btn btn-default" type="button" onclick="Productions.addIngredientRow()">新增原料</button></div>';
        },

        addIngredientRow() {
            const container = document.getElementById('productionIngredientRows');
            if (container) {
                container.insertAdjacentHTML('beforeend', this.ingredientRowHtml({}));
            }
        },

        removeIngredientRow(button) {
            const container = document.getElementById('productionIngredientRows');
            const row = button.closest('.ingredient-row');
            if (container && row && container.querySelectorAll('.ingredient-row').length > 1) {
                row.remove();
            }
        },

        async showAdd() {
            await this.ensureRefs();
            const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button><button class="btn btn-primary" onclick="Productions.save()">保存</button>';
            showLargeModal('新增制作记录', this.formHtml(), footer);
        },

        async showEdit(id) {
            await this.ensureRefs();
            const detail = await API.get('/production/' + id);
            if (!detail || detail.__failed) return;
            const footer = '<button class="btn btn-default" onclick="closeModal()">取消</button><button class="btn btn-primary" onclick="Productions.save(' + id + ')">保存</button>';
            showLargeModal('编辑制作记录', this.formHtml(detail), footer);
        },

        async showDetail(id) {
            const detail = await API.get('/production/' + id);
            if (!detail || detail.__failed) return;
            const ingredients = detail.ingredients || [];
            const ingredientTable = ingredients.length ? ('<div class="table-wrapper"><table class="data-table"><thead><tr><th>原料</th><th>批次号</th><th>用量</th><th>单位</th><th>备注</th></tr></thead><tbody>' +
                ingredients.map(row => '<tr><td>' + escapeHtml(row.ingredientName || '-') + '</td><td>' + escapeHtml(row.batchNo || '-') + '</td><td>' +
                    escapeHtml(row.quantity || '-') + '</td><td>' + escapeHtml(row.unit || '-') + '</td><td>' + escapeHtml(row.note || '-') + '</td></tr>').join('') +
                '</tbody></table></div>') : renderEmpty('暂无原料明细');
            const body = '<div class="detail-grid">' +
                renderDetailItem('制作编号', displayText(detail.productionNo)) +
                renderDetailItem('成品批次号', displayText(detail.finishedBatchNo)) +
                renderDetailItem('菜品', displayText(detail.dishName)) +
                renderDetailItem('窗口', displayText(detail.windowName)) +
                renderDetailItem('制作人员', displayText(detail.producerName)) +
                renderDetailItem('制作时间', displayText(formatDate(detail.productionTime))) +
                renderDetailItem('成品数量', displayText(detail.finishedQuantity ? (detail.finishedQuantity + ' ' + (detail.unit || '')) : '-')) +
                renderDetailItem('备注', displayText(detail.note), true) +
                renderDetailItem('原料批次明细', ingredientTable, true) +
                '</div>';
            const footer = '<button class="btn btn-default" onclick="closeModal()">关闭</button><button class="btn btn-primary" onclick="Traceability.openQuick(\'FINISHED_BATCH_NO\', \'' + escapeHtml(detail.finishedBatchNo || '') + '\')">追溯此批次</button>';
            showLargeModal('制作记录详情', body, footer);
        },

        async save(id) {
            const windowId = document.getElementById('p_windowId').value;
            const dishId = document.getElementById('p_dishId').value;
            const producerName = document.getElementById('p_producerName').value.trim();
            const finishedBatchNo = document.getElementById('p_finishedBatchNo').value.trim();
            const dish = pickById(this.refs.dishes, dishId);
            const window = pickById(this.refs.windows, windowId);
            if (!windowId || !dishId || !producerName || !finishedBatchNo) {
                Toast.error('窗口、菜品、制作人员、成品批次号不能为空');
                return;
            }
            if (dish && window && dish.windowId && String(dish.windowId) !== String(window.id)) {
                Toast.error('所选菜品与窗口不匹配');
                return;
            }
            const ingredientRows = Array.from(document.querySelectorAll('#productionIngredientRows .ingredient-row'));
            const ingredients = ingredientRows.map(row => ({
                batchId: row.querySelector('.ingredient-batch').value || null,
                quantity: row.querySelector('.ingredient-quantity').value || null,
                unit: row.querySelector('.ingredient-unit').value || null,
                note: row.querySelector('.ingredient-note').value || null
            })).filter(item => item.batchId);
            if (!ingredients.length) {
                Toast.error('请至少选择一条原料批次');
                return;
            }
            const body = {
                id: id || null,
                dishId: Number(dishId),
                dishName: dish ? dish.name : '',
                windowId: Number(windowId),
                windowName: window ? window.name : '',
                producerName,
                finishedBatchNo,
                productionTime: toDateTimeString(document.getElementById('p_productionTime').value),
                finishedQuantity: document.getElementById('p_finishedQuantity').value || null,
                unit: document.getElementById('p_unit').value.trim(),
                note: document.getElementById('p_note').value.trim(),
                ingredients
            };
            const result = id ? await API.put('/production', body) : await API.post('/production', body);
            if (result && !result.__failed) {
                Toast.success(id ? '更新成功' : '创建成功');
                closeModal();
                this.loadData();
            }
        }
    };

    const Alerts = {
        page: 1,
        alertType: '',
        status: '',

        render(page) {
            this.page = page || this.page || 1;
            document.getElementById('mainContent').innerHTML =
                '<div class="panel"><div class="panel-header"><span class="panel-title">主动预警</span><button class="btn btn-primary" onclick="Alerts.refreshNow()">刷新预警</button></div>' +
                '<div class="toolbar"><select class="form-select" id="alertType">' +
                '<option value="">全部类型</option>' +
                '<option value="SAMPLE_TIMEOUT"' + (this.alertType === 'SAMPLE_TIMEOUT' ? ' selected' : '') + '>留样超时</option>' +
                '<option value="DESTROY_TIMEOUT"' + (this.alertType === 'DESTROY_TIMEOUT' ? ' selected' : '') + '>销毁超时</option>' +
                '<option value="FEEDBACK_CLUSTER"' + (this.alertType === 'FEEDBACK_CLUSTER' ? ' selected' : '') + '>投诉聚集</option>' +
                '</select><select class="form-select" id="alertStatus">' +
                '<option value="">全部状态</option>' +
                '<option value="PENDING"' + (this.status === 'PENDING' ? ' selected' : '') + '>待处理</option>' +
                '<option value="PROCESSING"' + (this.status === 'PROCESSING' ? ' selected' : '') + '>处理中</option>' +
                '<option value="RESOLVED"' + (this.status === 'RESOLVED' ? ' selected' : '') + '>已解决</option>' +
                '</select><button class="btn btn-default" onclick="Alerts.search()">筛选</button></div>' +
                '<div id="alertTable">' + renderLoading() + '</div></div>';
            this.loadData();
        },

        async loadData() {
            const data = await API.get('/alert/list?' + buildSearchParams({
                pageNum: this.page,
                pageSize: 10,
                alertType: this.alertType,
                status: this.status
            }));
            const list = data && data.records ? data.records : [];
            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr><th>类型</th><th>级别</th><th>标题</th><th>对象</th><th>状态</th><th>最近触发</th><th>操作</th></tr></thead><tbody>';
            if (!list.length) {
                html += '<tr><td colspan="7" class="table-empty">暂无预警</td></tr>';
            }
            list.forEach(item => {
                html += '<tr><td>' + escapeHtml(getAlertTypeText(item.alertType)) + '</td><td>' + getAlertLevelBadge(item.alertLevel) + '</td>' +
                    '<td>' + escapeHtml(item.title || '-') + '</td><td>' + escapeHtml(item.relatedNo || '-') + '</td>' +
                    '<td>' + getAlertStatusBadge(item.status) + '</td><td>' + formatDate(item.lastTriggerTime) + '</td>' +
                    '<td><button class="btn-link" onclick="Alerts.jumpByRecord(' + item.id + ', \'' + escapeHtml(item.alertType || '') + '\', \'' + escapeHtml(item.relatedNo || '') + '\')">去处理</button>' +
                    '<button class="btn-link" onclick="Alerts.markProcessing(' + item.id + ')">处理中</button>' +
                    '<button class="btn-link" onclick="Alerts.markResolved(' + item.id + ')">已解决</button></td></tr>';
            });
            html += '</tbody></table></div>' + renderPagination(data.current || this.page, data.total || 0, data.pages || 1, 'Alerts.goPage');
            document.getElementById('alertTable').innerHTML = html;
        },

        goPage(page) {
            this.page = page;
            this.loadData();
        },

        search() {
            this.alertType = document.getElementById('alertType').value;
            this.status = document.getElementById('alertStatus').value;
            this.page = 1;
            this.loadData();
        },

        async refreshNow() {
            const result = await API.post('/alert/refresh', {});
            if (result && !result.__failed) {
                Toast.success('预警已刷新');
                if (document.getElementById('alertTable')) {
                    this.loadData();
                }
            }
        },

        async updateStatus(id, status) {
            const result = await fetch(API.BASE + '/alert/' + id + '/status?status=' + encodeURIComponent(status), {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + API.getToken()
                }
            }).then(resp => resp.json()).catch(() => null);
            if (result && (result.code === 0 || result.code === 200)) {
                Toast.success('状态已更新');
                if (document.getElementById('alertTable')) {
                    this.loadData();
                }
            }
        },

        markProcessing(id) {
            this.updateStatus(id, 'PROCESSING');
        },

        markResolved(id) {
            this.updateStatus(id, 'RESOLVED');
        },

        openFilter(type) {
            this.alertType = type || '';
            this.status = 'PENDING';
            this.page = 1;
            Router.navigate('alerts');
        },

        jumpByRecord(id, alertType, relatedNo) {
            if (alertType === 'FEEDBACK_CLUSTER') {
                Feedbacks.openPending();
            } else {
                Traceability.openQuick('SAMPLE_NO', relatedNo);
            }
            this.markProcessing(id);
        }
    };

    const Traceability = {
        pendingQuery: null,

        render() {
            document.getElementById('mainContent').innerHTML =
                '<div class="panel"><div class="panel-header"><span class="panel-title">一键追溯</span></div>' +
                '<div class="toolbar"><select class="form-select" id="traceType">' +
                '<option value="ALL">自动识别</option>' +
                '<option value="SAMPLE_NO">留样编号</option>' +
                '<option value="FINISHED_BATCH_NO">成品批次号</option>' +
                '<option value="RAW_BATCH_NO">原料批次号</option>' +
                '<option value="FEEDBACK_ID">反馈ID</option>' +
                '<option value="DISH_NAME">菜品名称</option>' +
                '</select><input class="form-input" id="traceKeyword" placeholder="输入留样编号 / 批次号 / 菜品名称">' +
                '<button class="btn btn-primary" onclick="Traceability.search()">开始追溯</button></div>' +
                '<div id="traceResult">' + renderEmpty('请输入关键词后开始追溯') + '</div></div>';
            if (this.pendingQuery) {
                document.getElementById('traceType').value = this.pendingQuery.type || 'ALL';
                document.getElementById('traceKeyword').value = this.pendingQuery.keyword || '';
                const pending = this.pendingQuery;
                this.pendingQuery = null;
                this.search(pending.type, pending.keyword);
            }
        },

        openQuick(type, keyword) {
            this.pendingQuery = { type: type || 'ALL', keyword: keyword || '' };
            Router.navigate('trace');
        },

        async search(type, keyword) {
            const queryType = type || document.getElementById('traceType').value;
            const queryKeyword = (keyword || document.getElementById('traceKeyword').value || '').trim();
            if (!queryKeyword) {
                Toast.warning('请输入追溯关键词');
                return;
            }
            const container = document.getElementById('traceResult');
            container.innerHTML = renderLoading();
            const data = await API.get('/trace/query?' + buildSearchParams({
                type: queryType,
                keyword: queryKeyword
            }));
            if (!data || data.__failed) {
                container.innerHTML = renderEmpty('追溯失败');
                return;
            }
            this.renderResult(data);
        },

        renderResult(data) {
            const container = document.getElementById('traceResult');
            if (!data.matched) {
                container.innerHTML = renderEmpty('没有找到可追溯的记录');
                return;
            }
            const summary = data.summary || {};
            const productionCards = (data.productionRecords || []).map(item => {
                const ingredientTable = (item.ingredients || []).length ? (
                    '<div class="table-wrapper" style="margin-top:12px;"><table class="data-table"><thead><tr><th>原料</th><th>批次号</th><th>用量</th><th>单位</th></tr></thead><tbody>' +
                    item.ingredients.map(row => '<tr><td>' + escapeHtml(row.ingredientName || '-') + '</td><td>' + escapeHtml(row.batchNo || '-') + '</td><td>' + escapeHtml(row.quantity || '-') + '</td><td>' + escapeHtml(row.unit || '-') + '</td></tr>').join('') +
                    '</tbody></table></div>'
                ) : renderEmpty('暂无原料明细');
                return '<div class="panel" style="margin-top:16px;"><div class="panel-header"><span class="panel-title">' + escapeHtml(item.dishName || '-') + ' / ' + escapeHtml(item.finishedBatchNo || '-') + '</span>' +
                    '<button class="btn btn-default" onclick="Productions.showDetail(' + item.id + ')">查看制作记录</button></div><div class="detail-grid">' +
                    renderDetailItem('制作编号', displayText(item.productionNo)) +
                    renderDetailItem('窗口', displayText(item.windowName)) +
                    renderDetailItem('制作人员', displayText(item.producerName)) +
                    renderDetailItem('制作时间', displayText(formatDate(item.productionTime))) +
                    renderDetailItem('关联留样', displayText(item.sampleCount)) +
                    renderDetailItem('关联反馈', displayText(item.feedbackCount)) +
                    renderDetailItem('备注', displayText(item.note), true) +
                    renderDetailItem('原料明细', ingredientTable, true) +
                    '</div></div>';
            }).join('');

            const sampleTable = (data.samples || []).length ? (
                '<div class="table-wrapper"><table class="data-table"><thead><tr><th>留样编号</th><th>菜品</th><th>成品批次</th><th>留样时间</th><th>状态</th></tr></thead><tbody>' +
                data.samples.map(item => '<tr><td>' + escapeHtml(item.sampleNo || '-') + '</td><td>' + escapeHtml(item.dishName || '-') + '</td><td>' + escapeHtml(item.finishedBatchNo || '-') + '</td><td>' + formatDate(item.sampleDate) + '</td><td>' + Samples.statusBadge(item.status) + '</td></tr>').join('') +
                '</tbody></table></div>'
            ) : renderEmpty('暂无关联留样');

            const feedbackTable = (data.feedbacks || []).length ? (
                '<div class="table-wrapper"><table class="data-table"><thead><tr><th>ID</th><th>类型</th><th>窗口</th><th>菜品</th><th>状态</th><th>时间</th></tr></thead><tbody>' +
                data.feedbacks.map(item => '<tr><td>' + escapeHtml(item.id || '-') + '</td><td>' + escapeHtml(getFeedbackTypeText(item.type)) + '</td><td>' + escapeHtml(item.windowName || '-') + '</td><td>' + escapeHtml(item.dishName || '-') + '</td><td>' + getFeedbackStatusHtml(item.status) + '</td><td>' + formatDate(item.createTime) + '</td></tr>').join('') +
                '</tbody></table></div>'
            ) : renderEmpty('暂无关联反馈');

            const rawBatchTable = (data.rawBatches || []).length ? (
                '<div class="table-wrapper"><table class="data-table"><thead><tr><th>原料批次</th><th>原料名称</th><th>供应商</th><th>联系方式</th><th>检验结果</th><th>证照</th></tr></thead><tbody>' +
                data.rawBatches.map(item => '<tr><td>' + escapeHtml(item.batchNo || '-') + '</td><td>' + escapeHtml(item.name || '-') + '</td><td>' + escapeHtml(item.supplier || '-') + '</td><td>' + escapeHtml(item.supplierContact || '-') + '</td><td>' + escapeHtml(item.inspectionResult || '-') + '</td><td>' + renderFileLinks(item.qualificationFiles) + '</td></tr>').join('') +
                '</tbody></table></div>'
            ) : renderEmpty('暂无原料批次');

            container.innerHTML =
                '<div class="stats-grid" style="margin-bottom:16px;">' +
                '<div class="stat-card green"><div class="stat-title">制作记录</div><div class="stat-value">' + escapeHtml(summary.productionCount || 0) + '</div></div>' +
                '<div class="stat-card blue"><div class="stat-title">关联留样</div><div class="stat-value">' + escapeHtml(summary.sampleCount || 0) + '</div></div>' +
                '<div class="stat-card purple"><div class="stat-title">关联反馈</div><div class="stat-value">' + escapeHtml(summary.feedbackCount || 0) + '</div></div>' +
                '<div class="stat-card orange"><div class="stat-title">原料批次</div><div class="stat-value">' + escapeHtml(summary.rawBatchCount || 0) + '</div></div></div>' +
                productionCards +
                '<div class="panel" style="margin-top:16px;"><div class="panel-header"><span class="panel-title">关联留样</span></div>' + sampleTable + '</div>' +
                '<div class="panel" style="margin-top:16px;"><div class="panel-header"><span class="panel-title">关联反馈</span></div>' + feedbackTable + '</div>' +
                '<div class="panel" style="margin-top:16px;"><div class="panel-header"><span class="panel-title">原料批次</span></div>' + rawBatchTable + '</div>';
        }
    };

    Object.assign(Dishes, {
        normalizeDishImageUrl(url) {
            if (!url) return '';
            const value = String(url).trim();
            if (!value) return '';
            if (/^(https?:)?\/\//i.test(value) || /^data:/i.test(value)) return value;
            if (value.startsWith('/')) return value;
            return '/' + value;
        },

        renderDishImageThumb(url, alt) {
            const src = this.normalizeDishImageUrl(url);
            if (!src) {
                return '<div class="thumb-placeholder">暂无图片</div>';
            }
            return '<div class="thumb-box"><img class="thumb-img" src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt || '菜品图片') + '"></div>';
        },

        renderImagePicker(url) {
            const src = this.normalizeDishImageUrl(url);
            const imageHtml = src
                ? '<img class="upload-preview-image" src="' + escapeHtml(src) + '" alt="菜品图片">'
                : '<div class="upload-empty">上传后在这里预览</div>';
            const statusText = src ? '已上传图片' : '未上传图片';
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
            const src = this.normalizeDishImageUrl(url);

            if (input) input.value = url || '';
            if (preview) {
                preview.innerHTML = src
                    ? '<img class="upload-preview-image" src="' + escapeHtml(src) + '" alt="菜品图片">'
                    : '<div class="upload-empty">上传后在这里预览</div>';
            }
            if (status) {
                status.textContent = src ? '已上传图片' : '未上传图片';
            }
        },

        async onImageSelected(event) {
            const file = event && event.target && event.target.files ? event.target.files[0] : null;
            if (!file) return;
            Toast.warning('正在上传图片...');
            const result = await API.upload(file);
            if (result && !result.__failed) {
                this.updateImagePreview(result);
                Toast.success('图片上传成功');
            }
            if (event && event.target) event.target.value = '';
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
            (this.windowList || []).forEach(w => {
                windowMap[w.id] = (w.canteenName ? (w.canteenName + '-') : '') + (w.name || '');
            });

            let html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
                '<th>ID</th><th>图片</th><th>菜品名称</th><th>分类</th><th>所属窗口</th><th>价格</th><th>创建时间</th><th>操作</th>' +
                '</tr></thead><tbody>';
            data.records.forEach(d => {
                html += '<tr>' +
                    '<td>' + d.id + '</td>' +
                    '<td>' + this.renderDishImageThumb(d.imageUrl, d.name) + '</td>' +
                    '<td>' + escapeHtml(d.name || '-') + '</td>' +
                    '<td>' + escapeHtml(d.category || '-') + '</td>' +
                    '<td>' + escapeHtml(windowMap[d.windowId] || d.windowId || '-') + '</td>' +
                    '<td>' + (d.price != null ? (d.price + ' 元') : '-') + '</td>' +
                    '<td>' + formatDate(d.createTime) + '</td>' +
                    '<td><button class="btn-link" onclick="Dishes.showEdit(' + d.id + ')">编辑</button>' +
                    '<button class="btn-link danger" onclick="Dishes.remove(' + d.id + ')">删除</button></td>' +
                    '</tr>';
            });
            html += '</tbody></table></div>';
            html += renderPagination(data.current, data.total, data.pages, 'Dishes.goPage');
            container.innerHTML = html;
        },

        formHtml(dish) {
            const d = dish || {};
            let windowOpts = '<option value="">请选择窗口</option>';
            (this.windowList || []).forEach(w => {
                windowOpts += '<option value="' + w.id + '"' + (d.windowId == w.id ? ' selected' : '') + '>' +
                    escapeHtml((w.canteenName ? (w.canteenName + '-') : '') + (w.name || '')) +
                    '</option>';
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
        }
    });

    window.Productions = Productions;
    window.Alerts = Alerts;
    window.Traceability = Traceability;
})();
