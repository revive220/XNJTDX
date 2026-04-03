(function () {
    function escapeHtmlSafe(str) {
        if (typeof escapeHtml === 'function') {
            return escapeHtml(str);
        }
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderLoadingSafe() {
        if (typeof renderLoading === 'function') return renderLoading();
        return '<div class="loading-spinner"><div class="spinner"></div></div>';
    }

    function renderPaginationSafe(current, total, pages, onPage) {
        if (typeof renderPagination === 'function') {
            return renderPagination(current, total, pages, onPage);
        }
        if (pages <= 1) return '';
        var html = '<div class="pagination">';
        html += '<span class="page-info">Total ' + total + '</span>';
        html += '<button class="page-btn" ' + (current <= 1 ? 'disabled' : '') +
            ' onclick="' + onPage + '(' + (current - 1) + ')">&lt;</button>';
        for (var i = 1; i <= pages; i++) {
            html += '<button class="page-btn ' + (i === current ? 'active' : '') +
                '" onclick="' + onPage + '(' + i + ')">' + i + '</button>';
        }
        html += '<button class="page-btn" ' + (current >= pages ? 'disabled' : '') +
            ' onclick="' + onPage + '(' + (current + 1) + ')">&gt;</button>';
        html += '</div>';
        return html;
    }

    function showLargeModalSafe(title, bodyHtml, footerHtml) {
        if (typeof showLargeModal === 'function') {
            showLargeModal(title, bodyHtml, footerHtml);
            return;
        }
        if (typeof showModal === 'function') {
            showModal(title, bodyHtml, footerHtml);
        }
    }

    function closeModalSafe() {
        if (typeof closeModal === 'function') {
            closeModal();
            return;
        }
        var m = document.getElementById('modalOverlay');
        if (m) m.remove();
    }

    Object.assign(App, {
        showApp: function () {
            document.getElementById('loginOverlay').classList.add('hidden');
            document.getElementById('appContainer').classList.remove('hidden');

            var user = API.getUser();
            if (user) {
                document.getElementById('headerUser').textContent =
                    user.realName || user.username || '管理员';
            }
            this.fetchUserInfo();

            document.getElementById('sidebarNav').addEventListener('click', function (e) {
                var item = e.target.closest('.nav-item');
                if (item && item.dataset.route) {
                    Router.navigate(item.dataset.route);
                }
            });

            Router.routes = {};
            Router.register('dashboard', function () { Dashboard.render(); });
            Router.register('users', function () { Users.render(); });
            Router.register('dishes', function () { Dishes.render(); });
            Router.register('boms', function () { Boms.render(); });
            Router.register('windows', function () { Windows.render(); });
            Router.register('samples', function () { Samples.render(); });
            Router.register('rules', function () { Rules.render(); });
            Router.register('feedbacks', function () { Feedbacks.render(); });
            Router.register('logs', function () { Logs.render(); });
            Router.register('articles', function () { Articles.render(); });
            Router.register('mealtimes', function () { MealTimes.render(); });
            Router.register('batches', function () { Batches.render(); });

            Router.init();
        }
    });

    var Boms = {
        page: 1,
        keyword: '',
        dishId: '',
        status: '',
        refs: null,

        ensureRefs: async function () {
            if (this.refs) return this.refs;
            var dishes = await API.get('/dish/all');
            this.refs = { dishes: dishes || [] };
            return this.refs;
        },

        render: async function (page) {
            this.page = page || this.page || 1;
            await this.ensureRefs();
            document.getElementById('mainContent').innerHTML =
                '<div class="panel"><div class="panel-header"><span class="panel-title">BOM 配方管理</span>' +
                '<button class="btn btn-primary" onclick="Boms.showAdd()">新增配方</button></div>' +
                '<div class="toolbar">' +
                '<input class="form-input" id="bomKeyword" placeholder="BOM编号 / 配方名 / 菜品名" value="' + escapeHtmlSafe(this.keyword || '') + '">' +
                '<select class="form-select" id="bomDish"><option value="">全部菜品</option>' +
                (this.refs.dishes || []).map(function (item) {
                    return '<option value="' + item.id + '"' +
                        (String(Boms.dishId) === String(item.id) ? ' selected' : '') + '>' +
                        escapeHtmlSafe(item.name || '-') + '</option>';
                }).join('') +
                '</select>' +
                '<select class="form-select" id="bomStatus">' +
                '<option value="">全部状态</option>' +
                '<option value="1"' + (String(this.status) === '1' ? ' selected' : '') + '>启用</option>' +
                '<option value="0"' + (String(this.status) === '0' ? ' selected' : '') + '>停用</option>' +
                '</select>' +
                '<button class="btn btn-default" onclick="Boms.search()">搜索</button>' +
                '</div><div id="bomTable">' + renderLoadingSafe() + '</div></div>';
            this.loadData();
        },

        loadData: async function () {
            var params = [];
            params.push('pageNum=' + this.page);
            params.push('pageSize=10');
            if (this.keyword) params.push('keyword=' + encodeURIComponent(this.keyword));
            if (this.dishId) params.push('dishId=' + encodeURIComponent(this.dishId));
            if (this.status !== '') params.push('status=' + encodeURIComponent(this.status));

            var data = await API.get('/bom/list?' + params.join('&'));
            var list = data && data.records ? data.records : [];

            var html = '<div class="table-wrapper"><table class="data-table"><thead><tr>' +
                '<th>BOM编号</th><th>配方名</th><th>菜品</th><th>版本</th><th>默认</th><th>状态</th><th>更新时间</th><th>操作</th>' +
                '</tr></thead><tbody>';

            if (!list.length) {
                html += '<tr><td colspan="8" class="table-empty">暂无数据</td></tr>';
            }
            list.forEach(function (item) {
                html += '<tr><td>' + escapeHtmlSafe(item.bomNo || '-') + '</td>' +
                    '<td>' + escapeHtmlSafe(item.bomName || '-') + '</td>' +
                    '<td>' + escapeHtmlSafe(item.dishName || '-') + '</td>' +
                    '<td>' + escapeHtmlSafe(item.versionNo || '-') + '</td>' +
                    '<td>' + (Number(item.isDefault) === 1
                        ? '<span class="badge badge-blue">默认</span>'
                        : '<span class="badge badge-gray">否</span>') + '</td>' +
                    '<td>' + (Number(item.status) === 1
                        ? '<span class="badge badge-green">启用</span>'
                        : '<span class="badge badge-gray">停用</span>') + '</td>' +
                    '<td>' + (typeof formatDate === 'function' ? formatDate(item.updateTime) : (item.updateTime || '-')) + '</td>' +
                    '<td>' +
                    '<button class="btn-link" onclick="Boms.showDetail(' + item.id + ')">详情</button>' +
                    '<button class="btn-link" onclick="Boms.showEdit(' + item.id + ')">编辑</button>' +
                    (Number(item.isDefault) === 1 ? '' : '<button class="btn-link" onclick="Boms.setDefault(' + item.id + ')">设默认</button>') +
                    '<button class="btn-link" onclick="Boms.remove(' + item.id + ')">删除</button>' +
                    '</td></tr>';
            });
            html += '</tbody></table></div>';
            html += renderPaginationSafe(data.current || this.page, data.total || 0, data.pages || 1, 'Boms.goPage');

            document.getElementById('bomTable').innerHTML = html;
        },

        goPage: function (page) {
            this.page = page;
            this.loadData();
        },

        search: function () {
            this.keyword = document.getElementById('bomKeyword').value.trim();
            this.dishId = document.getElementById('bomDish').value;
            this.status = document.getElementById('bomStatus').value;
            this.page = 1;
            this.loadData();
        },

        itemRowHtml: function (row) {
            var item = row || {};
            return '<div class="bom-item-row" style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1fr 1.5fr auto;gap:8px;margin-bottom:10px;">' +
                '<input class="form-input bom-item-name" placeholder="原料名称" value="' + escapeHtmlSafe(item.ingredientName || '') + '">' +
                '<input class="form-input bom-item-qty" type="number" step="0.01" placeholder="用量" value="' + escapeHtmlSafe(item.quantity || '') + '">' +
                '<input class="form-input bom-item-unit" placeholder="单位" value="' + escapeHtmlSafe(item.unit || '') + '">' +
                '<input class="form-input bom-item-loss" type="number" step="0.01" placeholder="损耗率%" value="' + escapeHtmlSafe(item.lossRate || '') + '">' +
                '<input class="form-input bom-item-sort" type="number" placeholder="排序" value="' + escapeHtmlSafe(item.sortOrder || '') + '">' +
                '<input class="form-input bom-item-note" placeholder="备注" value="' + escapeHtmlSafe(item.note || '') + '">' +
                '<button class="btn btn-default" type="button" onclick="Boms.removeItemRow(this)">移除</button>' +
                '</div>';
        },

        formHtml: function (data) {
            var record = data || {};
            var dishOptions = (this.refs.dishes || []).map(function (dish) {
                return '<option value="' + dish.id + '"' +
                    (String(record.dishId) === String(dish.id) ? ' selected' : '') + '>' +
                    escapeHtmlSafe(dish.name || '-') + '</option>';
            }).join('');
            var rows = record.items && record.items.length ? record.items : [{}];
            return '<div class="form-row"><div class="form-group"><label>BOM编号</label>' +
                '<input class="form-input full" id="bom_no" placeholder="不填则自动生成" value="' + escapeHtmlSafe(record.bomNo || '') + '"></div>' +
                '<div class="form-group"><label>配方名称 <span class="required">*</span></label>' +
                '<input class="form-input full" id="bom_name" value="' + escapeHtmlSafe(record.bomName || '') + '"></div></div>' +
                '<div class="form-row"><div class="form-group"><label>菜品 <span class="required">*</span></label>' +
                '<select class="form-input full" id="bom_dishId"><option value="">请选择菜品</option>' + dishOptions + '</select></div>' +
                '<div class="form-group"><label>版本号</label>' +
                '<input class="form-input full" id="bom_versionNo" type="number" value="' + escapeHtmlSafe(record.versionNo || 1) + '"></div></div>' +
                '<div class="form-row"><div class="form-group"><label>状态</label>' +
                '<select class="form-input full" id="bom_status"><option value="1"' + (Number(record.status || 1) === 1 ? ' selected' : '') + '>启用</option>' +
                '<option value="0"' + (Number(record.status) === 0 ? ' selected' : '') + '>停用</option></select></div>' +
                '<div class="form-group"><label>&nbsp;</label><label style="display:flex;align-items:center;gap:8px;height:40px;">' +
                '<input type="checkbox" id="bom_isDefault" ' + (Number(record.isDefault) === 1 ? 'checked' : '') + '>设为该菜品默认BOM</label></div></div>' +
                '<div class="form-group"><label>备注</label><textarea class="form-textarea full" id="bom_remark">' + escapeHtmlSafe(record.remark || '') + '</textarea></div>' +
                '<div class="form-group"><label>配方明细 <span class="required">*</span></label>' +
                '<div id="bomItemRows">' + rows.map(function (row) { return Boms.itemRowHtml(row); }).join('') + '</div>' +
                '<button class="btn btn-default" type="button" onclick="Boms.addItemRow()">新增明细</button></div>';
        },

        addItemRow: function () {
            var container = document.getElementById('bomItemRows');
            if (container) container.insertAdjacentHTML('beforeend', this.itemRowHtml({}));
        },

        removeItemRow: function (button) {
            var container = document.getElementById('bomItemRows');
            var row = button.closest('.bom-item-row');
            if (container && row && container.querySelectorAll('.bom-item-row').length > 1) {
                row.remove();
            }
        },

        showAdd: async function () {
            await this.ensureRefs();
            var footer = '<button class="btn btn-default" onclick="Boms.close()">取消</button>' +
                '<button class="btn btn-primary" onclick="Boms.save()">保存</button>';
            showLargeModalSafe('新增BOM', this.formHtml({}), footer);
        },

        showEdit: async function (id) {
            await this.ensureRefs();
            var detail = await API.get('/bom/' + id);
            if (!detail || detail.__failed) return;
            var footer = '<button class="btn btn-default" onclick="Boms.close()">取消</button>' +
                '<button class="btn btn-primary" onclick="Boms.save(' + id + ')">保存</button>';
            showLargeModalSafe('编辑BOM', this.formHtml(detail), footer);
        },

        showDetail: async function (id) {
            var detail = await API.get('/bom/' + id);
            if (!detail || detail.__failed) return;
            var items = detail.items || [];
            var itemTable = items.length
                ? ('<div class="table-wrapper"><table class="data-table"><thead><tr>' +
                    '<th>原料</th><th>用量</th><th>单位</th><th>损耗率(%)</th><th>排序</th><th>备注</th>' +
                    '</tr></thead><tbody>' +
                    items.map(function (row) {
                        return '<tr><td>' + escapeHtmlSafe(row.ingredientName || '-') + '</td>' +
                            '<td>' + escapeHtmlSafe(row.quantity || '-') + '</td>' +
                            '<td>' + escapeHtmlSafe(row.unit || '-') + '</td>' +
                            '<td>' + escapeHtmlSafe(row.lossRate || 0) + '</td>' +
                            '<td>' + escapeHtmlSafe(row.sortOrder || '-') + '</td>' +
                            '<td>' + escapeHtmlSafe(row.note || '-') + '</td></tr>';
                    }).join('') + '</tbody></table></div>')
                : '<div class="text-muted">暂无配方明细</div>';

            var body = '<div class="detail-grid">' +
                '<div class="detail-item"><div class="detail-label">BOM编号</div><div class="detail-value">' + escapeHtmlSafe(detail.bomNo || '-') + '</div></div>' +
                '<div class="detail-item"><div class="detail-label">配方名称</div><div class="detail-value">' + escapeHtmlSafe(detail.bomName || '-') + '</div></div>' +
                '<div class="detail-item"><div class="detail-label">菜品</div><div class="detail-value">' + escapeHtmlSafe(detail.dishName || '-') + '</div></div>' +
                '<div class="detail-item"><div class="detail-label">版本</div><div class="detail-value">' + escapeHtmlSafe(detail.versionNo || '-') + '</div></div>' +
                '<div class="detail-item"><div class="detail-label">默认BOM</div><div class="detail-value">' +
                (Number(detail.isDefault) === 1 ? '<span class="badge badge-blue">默认</span>' : '<span class="badge badge-gray">否</span>') +
                '</div></div>' +
                '<div class="detail-item"><div class="detail-label">状态</div><div class="detail-value">' +
                (Number(detail.status) === 1 ? '<span class="badge badge-green">启用</span>' : '<span class="badge badge-gray">停用</span>') +
                '</div></div>' +
                '<div class="detail-item full-width"><div class="detail-label">备注</div><div class="detail-value">' + escapeHtmlSafe(detail.remark || '-') + '</div></div>' +
                '<div class="detail-item full-width"><div class="detail-label">配方明细</div><div class="detail-value">' + itemTable + '</div></div>' +
                '</div>';
            showLargeModalSafe('BOM详情', body, '<button class="btn btn-default" onclick="Boms.close()">关闭</button>');
        },

        toNumber: function (value, fallback) {
            if (value === null || value === undefined || value === '') return fallback;
            var num = Number(value);
            return isNaN(num) ? fallback : num;
        },

        save: async function (id) {
            var dishId = document.getElementById('bom_dishId').value;
            var bomName = document.getElementById('bom_name').value.trim();
            if (!dishId) {
                Toast.error('请选择菜品');
                return;
            }
            if (!bomName) {
                Toast.error('请输入BOM名称');
                return;
            }

            var rows = Array.prototype.slice.call(document.querySelectorAll('#bomItemRows .bom-item-row'));
            var items = [];
            var sortDefault = 1;

            for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                var ingredientName = row.querySelector('.bom-item-name').value.trim();
                var quantityRaw = row.querySelector('.bom-item-qty').value;
                var unit = row.querySelector('.bom-item-unit').value.trim();
                var lossRateRaw = row.querySelector('.bom-item-loss').value;
                var sortOrderRaw = row.querySelector('.bom-item-sort').value;
                var note = row.querySelector('.bom-item-note').value.trim();
                var hasAny = ingredientName || quantityRaw || unit || lossRateRaw || sortOrderRaw || note;
                if (!hasAny) continue;
                if (!ingredientName || !quantityRaw || !unit) {
                    Toast.error('配方明细需填写原料、用量和单位');
                    return;
                }
                items.push({
                    ingredientName: ingredientName,
                    quantity: this.toNumber(quantityRaw, null),
                    unit: unit,
                    lossRate: this.toNumber(lossRateRaw, 0),
                    sortOrder: this.toNumber(sortOrderRaw, sortDefault),
                    note: note || null
                });
                sortDefault++;
            }

            if (!items.length) {
                Toast.error('请至少填写一条配方明细');
                return;
            }

            var body = {
                id: id || null,
                bomNo: document.getElementById('bom_no').value.trim(),
                bomName: bomName,
                dishId: Number(dishId),
                versionNo: this.toNumber(document.getElementById('bom_versionNo').value, 1),
                isDefault: document.getElementById('bom_isDefault').checked ? 1 : 0,
                status: this.toNumber(document.getElementById('bom_status').value, 1),
                remark: document.getElementById('bom_remark').value.trim(),
                items: items
            };

            var result = id ? await API.put('/bom', body) : await API.post('/bom', body);
            if (result && !result.__failed) {
                Toast.success(id ? '更新成功' : '创建成功');
                this.close();
                this.loadData();
            }
        },

        setDefault: async function (id) {
            var result = await API.put('/bom/' + id + '/default', {});
            if (result && !result.__failed) {
                Toast.success('已设为默认BOM');
                this.loadData();
            }
        },

        remove: async function (id) {
            if (!confirm('确定删除该BOM吗？')) return;
            var result = await API.del('/bom/' + id);
            if (result && !result.__failed) {
                Toast.success('删除成功');
                this.loadData();
            }
        },

        close: function () {
            closeModalSafe();
        }
    };

    window.Boms = Boms;
})();

