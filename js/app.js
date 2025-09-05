let tasksCache = [];
let currentDate = new Date();
let currentlyViewedDate = null;
let categoryColors = {};
const colorPalette = ["#4a90e2", "#50e3c2", "#f5a623", "#f8e71c", "#bd10e0", "#9013fe", "#417505", "#d0021b"];

function toLocalISOString(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setHours(0, 0, 0, 0);
    return new Date(d.setDate(diff));
}

function normalizeCategory(category) {
    return category ? category.toLowerCase().replace(/\s/g, '') : null;
}

function assignCategoryColors() {
    const normalizedCategories = [...new Set(tasksCache.map(task => normalizeCategory(task.category)).filter(Boolean))];
    categoryColors = {};
    normalizedCategories.forEach((category, index) => {
        categoryColors[category] = colorPalette[index % colorPalette.length];
    });
}

async function initializeApp() {
    tasksCache = await fetchTasks();
    assignCategoryColors();
    updateCategoryFilter();
    currentDate = new Date();
    applyFiltersAndSearch();
}

async function fetchTasks() {
    try {
        const res = await fetch('php/tasks.php?action=list');
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return await res.json();
    } catch (error) {
        console.error("Failed to fetch tasks:", error);
        return [];
    }
}

async function refreshViews(fullRedraw = true) {
    tasksCache = await fetchTasks();
    assignCategoryColors();
    updateCategoryFilter();
    
    if (fullRedraw) {
        applyFiltersAndSearch();
    } else {
        const weeklyView = document.getElementById('weekly-view');
        if (!weeklyView.classList.contains('hidden')) {
            updateWeeklyGraph(tasksCache);
            if (currentlyViewedDate) {
                const tasksForDay = tasksCache.filter(t => t.due_date === currentlyViewedDate);
                const taskListContainer = document.getElementById('task-list-container');
                if (taskListContainer) {
                    showTasksInContainer(currentlyViewedDate, tasksForDay, taskListContainer);
                }
            }
        } else {
            applyFiltersAndSearch();
        }
    }
}

function applyFiltersAndSearch() {
    const searchTerm = document.getElementById('search-box').value.toLowerCase().trim();
    const normalizedSearchTerm = searchTerm.replace(/\s/g, ''); 
    const categoryFilter = document.getElementById('category-filter').value;

    let filteredTasks = tasksCache.filter(task => {
        const normalizedTaskCategory = normalizeCategory(task.category);
        const normalizedFilterCategory = normalizeCategory(categoryFilter);
        const matchesCategory = categoryFilter === 'all' || normalizedTaskCategory === normalizedFilterCategory;

        const titleMatch = task.title && task.title.toLowerCase().replace(/\s/g, '').includes(normalizedSearchTerm);
        const descriptionMatch = task.description && task.description.toLowerCase().replace(/\s/g, '').includes(normalizedSearchTerm);
        const categoryMatch = normalizedTaskCategory && normalizedTaskCategory.includes(normalizedSearchTerm);

        const matchesSearch = searchTerm === '' || titleMatch || descriptionMatch || categoryMatch;
        
        return matchesCategory && matchesSearch;
    });

    const monthlyBtn = document.getElementById('show-monthly-btn');
    if (monthlyBtn.classList.contains('active')) {
        showMonthly(filteredTasks, currentDate);
    } else {
        showWeekly(filteredTasks, currentDate);
    }
}

function updateCategoryFilter() {
    const categoryDisplayMap = {};
    tasksCache.forEach(task => {
        if (task.category) {
            const normalized = normalizeCategory(task.category);
            if (normalized && !categoryDisplayMap[normalized]) {
                categoryDisplayMap[normalized] = task.category.trim();
            }
        }
    });
    const uniqueDisplayCategories = Object.values(categoryDisplayMap);

    const filterDropdown = document.getElementById('category-filter');
    const suggestionsDatalist = document.getElementById('category-suggestions');
    const currentCategory = filterDropdown.value;

    filterDropdown.innerHTML = '<option value="all">All Categories</option>';
    suggestionsDatalist.innerHTML = '';

    uniqueDisplayCategories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        filterDropdown.appendChild(option);
        suggestionsDatalist.appendChild(option.cloneNode(true));
    });

    if (uniqueDisplayCategories.map(c => normalizeCategory(c)).includes(normalizeCategory(currentCategory))) {
        filterDropdown.value = currentCategory;
    }
}

function showWeekly(tasksToDisplay, date) {
    const displayDate = new Date(date.getTime());
    const container = document.getElementById('weekly-view');
    container.classList.remove('hidden');
    document.getElementById('monthly-view').classList.add('hidden');
    
    container.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'view-header';
    const weekLabel = document.createElement('h2');
    const startOfWeekForLabel = getStartOfWeek(displayDate);
    const endOfWeekForLabel = new Date(startOfWeekForLabel.getTime());
    endOfWeekForLabel.setDate(endOfWeekForLabel.getDate() + 6);
    weekLabel.textContent = `${startOfWeekForLabel.toLocaleDateString()} - ${endOfWeekForLabel.toLocaleDateString()}`;
    header.appendChild(weekLabel);
    container.appendChild(header);

    const calendarContainer = document.createElement('div');
    calendarContainer.className = 'weekly-calendar-container';

    const prevButton = document.createElement('button');
    prevButton.textContent = '<';
    prevButton.className = 'week-nav-btn side-nav';
    prevButton.onclick = () => {
        currentDate.setDate(currentDate.getDate() - 7);
        applyFiltersAndSearch();
    };

    const nextButton = document.createElement('button');
    nextButton.textContent = '>';
    nextButton.className = 'week-nav-btn side-nav';
    nextButton.onclick = () => {
        currentDate.setDate(currentDate.getDate() + 7);
        applyFiltersAndSearch();
    };
    
    const graphContainer = document.createElement('div');
    graphContainer.className = 'week-graph';

    const startOfWeek = getStartOfWeek(displayDate);

    const taskMap = {};
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
        const day = new Date(startOfWeek.getTime());
        day.setDate(day.getDate() + i);
        const key = toLocalISOString(day);
        weekDays.push(key);
        taskMap[key] = [];

        const dayContainer = document.createElement('div');
        dayContainer.className = 'week-day-container';
        dayContainer.dataset.dateKey = key;
        
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.style.height = '0px'; 
        dayContainer.appendChild(bar);

        const dayLabel = document.createElement('div');
        dayLabel.textContent = day.toLocaleDateString('en-US', { weekday: 'short' });
        dayContainer.appendChild(dayLabel);
        
        dayContainer.addEventListener('click', (e) => {
            document.querySelectorAll('.week-day-container').forEach(d => d.classList.remove('selected-day'));
            e.currentTarget.classList.add('selected-day');
            showTasksInContainer(key, taskMap[key], taskListContainer);
        });
        graphContainer.appendChild(dayContainer);
    }

    tasksToDisplay.forEach(t => {
        if (taskMap.hasOwnProperty(t.due_date)) {
            taskMap[t.due_date].push(t);
        }
    });

    updateWeeklyGraph(tasksToDisplay, graphContainer);

    calendarContainer.appendChild(prevButton);
    calendarContainer.appendChild(graphContainer);
    calendarContainer.appendChild(nextButton);
    container.appendChild(calendarContainer);
    
    const taskListContainer = document.createElement('div');
    taskListContainer.id = 'task-list-container';
    container.appendChild(taskListContainer);

    const today = new Date();
    const startOfDisplayWeek = getStartOfWeek(displayDate);
    const startOfCurrentWeek = getStartOfWeek(today);

    let defaultDayKey = (startOfDisplayWeek.getTime() === startOfCurrentWeek.getTime()) ? toLocalISOString(today) : weekDays[0];
    const tasksForDefaultDay = taskMap[defaultDayKey] || [];
    showTasksInContainer(defaultDayKey, tasksForDefaultDay, taskListContainer);
    const defaultDayContainer = graphContainer.querySelector(`[data-date-key="${defaultDayKey}"]`);
    if(defaultDayContainer) defaultDayContainer.classList.add('selected-day');
}

function updateWeeklyGraph(tasksToDisplay, graphContainer = document.querySelector('.week-graph')) {
    if (!graphContainer) return;
    const startOfWeek = getStartOfWeek(currentDate);

    for (let i = 0; i < 7; i++) {
        const day = new Date(startOfWeek.getTime());
        day.setDate(day.getDate() + i);
        const key = toLocalISOString(day);
        
        const tasksForDay = tasksToDisplay.filter(t => t.due_date === key);
        const incompleteTasks = tasksForDay.filter(t => !t.is_done);

        const dayContainer = graphContainer.querySelector(`[data-date-key="${key}"]`);
        if (dayContainer) {
            const bar = dayContainer.querySelector('.bar');
            const height = Math.min(incompleteTasks.length * 30, 150);
            bar.style.height = height + 'px';
            bar.title = `${incompleteTasks.length} incomplete tasks`;
        }
    }
}

function showMonthly(tasksToDisplay, date) {
    document.getElementById('weekly-view').classList.add('hidden');
    const container = document.getElementById('monthly-view');
    container.classList.remove('hidden');
    container.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'view-header';

    const prevButton = document.createElement('button');
    prevButton.textContent = '<';
    prevButton.className = 'week-nav-btn';
    prevButton.onclick = () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        applyFiltersAndSearch();
    };

    const monthLabel = document.createElement('h2');
    monthLabel.textContent = date.toLocaleString('default', { month: 'long', year: 'numeric' });

    const nextButton = document.createElement('button');
    nextButton.textContent = '>';
    nextButton.className = 'week-nav-btn';
    nextButton.onclick = () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        applyFiltersAndSearch();
    };

    header.appendChild(prevButton);
    header.appendChild(monthLabel);
    header.appendChild(nextButton);
    container.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'month-grid';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        dayHeader.textContent = day;
        grid.appendChild(dayHeader);
    });

    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement('div'));

    for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        cell.className = 'day';
        const cellDate = new Date(year, month, d);
        const iso = toLocalISOString(cellDate);
        if (new Date().toDateString() === cellDate.toDateString()) cell.classList.add('today');

        const dateEl = document.createElement('div');
        dateEl.className = 'date';
        dateEl.textContent = d;
        cell.appendChild(dateEl);

        const tasksForDay = tasksToDisplay.filter(t => t.due_date === iso);
        const incompleteTasks = tasksForDay.filter(t => !t.is_done);
        if (incompleteTasks.length > 0) {
            const bar = document.createElement('div');
            bar.className = 'day-bar';
            bar.style.height = Math.min(incompleteTasks.length * 10, 40) + '%';
            cell.appendChild(bar);
        }
        cell.addEventListener('click', () => {
            openTaskModal('view-list');
            const modalContainer = document.getElementById('modal-view-content');
            populateTaskList(modalContainer, iso, tasksForDay);
        });
        grid.appendChild(cell);
    }
    container.appendChild(grid);
}

function showTasksInContainer(date, tasks, parentContainer) {
    currentlyViewedDate = date;
    let container = document.getElementById('task-list');
    if (container) container.remove();
    container = document.createElement('div');
    container.id = 'task-list';
    parentContainer.appendChild(container);
    
    populateTaskList(container, date, tasks);
}

function populateTaskList(container, date, tasks) {
    container.innerHTML = `<h3>Tasks on ${date}</h3>`;
    tasks.sort((a, b) => a.is_done - b.is_done || a.priority - b.priority);
    
    if (tasks.length === 0) {
        container.innerHTML += '<p>No tasks for this day.</p>';
        return;
    }

    tasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'task-item';
        if (task.is_done) item.classList.add('done');
        const normalizedCat = normalizeCategory(task.category);
        if (normalizedCat && categoryColors[normalizedCat]) {
            item.style.borderLeftColor = categoryColors[normalizedCat];
        }

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.is_done;
        checkbox.addEventListener('change', () => toggleDone(task.id, checkbox.checked));

        const infoContainer = document.createElement('div');
        infoContainer.className = 'task-info-container';
        infoContainer.addEventListener('click', () => showTaskDetails(task.id));

        const title = document.createElement('span');
        title.className = 'task-title-span';
        title.textContent = task.title;

        const category = document.createElement('span');
        category.className = 'task-category-span';
        category.textContent = task.category || '';
        if (normalizedCat && categoryColors[normalizedCat]) {
            category.style.backgroundColor = categoryColors[normalizedCat];
        }

        const description = document.createElement('span');
        description.className = 'task-description-span';
        description.textContent = task.description || '';
        
        infoContainer.appendChild(title);
        infoContainer.appendChild(category);
        infoContainer.appendChild(description);
        item.appendChild(checkbox);
        item.appendChild(infoContainer);
        container.appendChild(item);
    });
}

function showTaskDetails(taskId) {
    const task = tasksCache.find(t => t.id == taskId);
    if (!task) return;
    openTaskModal('view-details');
    const container = document.getElementById('modal-view-content');
    container.innerHTML = `<h2>${task.title}</h2><p><strong>Category:</strong> ${task.category || 'None'}</p><p><strong>Description:</strong> ${task.description || 'None'}</p><p><strong>Priority:</strong> ${task.priority}</p><p><strong>Due Date:</strong> ${task.due_date}</p><button id="edit-task-btn">Edit</button><button id="delete-task-btn">Delete</button>`;
    document.getElementById('edit-task-btn').addEventListener('click', () => openTaskModal('edit', task));
    document.getElementById('delete-task-btn').addEventListener('click', () => confirmDeleteTask(task.id));
}

function confirmDeleteTask(taskId) {
    document.getElementById('modal-view-content').classList.add('hidden');
    const confirmContainer = document.getElementById('modal-delete-confirmation');
    confirmContainer.classList.remove('hidden');
    document.getElementById('confirm-delete-btn').onclick = () => deleteTask(taskId);
    document.getElementById('cancel-delete-btn').onclick = () => showTaskDetails(taskId);
}

async function deleteTask(taskId) {
    await fetch('php/tasks.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=delete&id=${taskId}` });
    closeTaskModal();
    refreshViews();
}

async function toggleDone(id, isDone) {
    await fetch('php/tasks.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `action=done&id=${id}&is_done=${isDone}` });
    refreshViews(false);
}

function openTaskModal(mode, task = {}) {
    const modal = document.getElementById("task-modal");
    const viewContent = document.getElementById("modal-view-content");
    const formContent = document.getElementById("modal-form-content");
    const deleteConfirm = document.getElementById("modal-delete-confirmation");
    modal.classList.remove("hidden");
    viewContent.classList.add('hidden');
    formContent.classList.add('hidden');
    deleteConfirm.classList.add('hidden');

    if (mode === 'add' || mode === 'edit') {
        formContent.classList.remove('hidden');
        const form = document.getElementById("task-form");
        form.reset();
        form.id.value = mode === "edit" ? task.id : "";
        form.title.value = task.title || "";
        form.category.value = task.category || "";
        form.description.value = task.description || "";
        form.priority.value = task.priority || 5;
        form.due_date.value = task.due_date || toLocalISOString(new Date());
    } else if (mode === 'view-list' || mode === 'view-details') {
        viewContent.classList.remove('hidden');
    } else {
        viewContent.classList.remove('hidden');
    }
}

function closeTaskModal() {
    document.getElementById("task-modal").classList.add("hidden");
}

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();

    document.getElementById('show-weekly-btn').addEventListener('click', () => {
        document.getElementById('show-monthly-btn').classList.remove('active');
        document.getElementById('show-weekly-btn').classList.add('active');
        currentDate = new Date();
        applyFiltersAndSearch();
    });
    document.getElementById('show-monthly-btn').addEventListener('click', () => {
        document.getElementById('show-weekly-btn').classList.remove('active');
        document.getElementById('show-monthly-btn').classList.add('active');
        currentDate = new Date();
        applyFiltersAndSearch();
    });
    document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal('add'));
    document.getElementById('close-modal-btn').addEventListener('click', closeTaskModal);
    document.getElementById('search-box').addEventListener('input', applyFiltersAndSearch);
    document.getElementById('category-filter').addEventListener('change', applyFiltersAndSearch);

    document.getElementById('account-settings-btn').addEventListener('click', openAccountSettingsModal);
    document.getElementById('close-account-modal-btn').addEventListener('click', closeAccountSettingsModal);

    const taskForm = document.getElementById("task-form");
    taskForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(taskForm);
        formData.append("action", taskForm.id.value ? "edit" : "add");
        await fetch("php/tasks.php", { method: "POST", body: formData });
        closeTaskModal();
        refreshViews();
    });

    const changeUsernameForm = document.getElementById('change-username-form');
    changeUsernameForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(changeUsernameForm);
        formData.append('action', 'change_username');
        const response = await fetch('php/account.php', { method: 'POST', body: formData });
        const result = await response.json();
        if (response.ok) {
            alert(result.message);
            window.location.reload();
        } else {
            alert(`Error: ${result.error}`);
        }
    });

    const changePasswordForm = document.getElementById('change-password-form');
    changePasswordForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const newPassword = this.new_password.value;
        const confirmPassword = this.confirm_password.value;
        if (newPassword !== confirmPassword) {
            alert('New passwords do not match.');
            return;
        }
        const formData = new FormData(changePasswordForm);
        formData.append('action', 'change_password');
        const response = await fetch('php/account.php', { method: 'POST', body: formData });
        const result = await response.json();
        if (response.ok) {
            alert(result.message);
            changePasswordForm.reset();
        } else {
            alert(`Error: ${result.error}`);
        }
    });

    document.getElementById('delete-data-btn').addEventListener('click', async function() {
        if (confirm('Are you absolutely sure you want to delete all your tasks? This cannot be undone.')) {
            const formData = new FormData();
            formData.append('action', 'delete_all_data');
            const response = await fetch('php/account.php', { method: 'POST', body: formData });
            const result = await response.json();
            alert(result.message);
            refreshViews();
            closeAccountSettingsModal();
        }
    });
});

function openAccountSettingsModal() {
    document.getElementById('account-settings-modal').classList.remove('hidden');
}

function closeAccountSettingsModal() {
    document.getElementById('account-settings-modal').classList.add('hidden');
}