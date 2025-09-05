<?php
session_start();
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}
?>
<!DOCTYPE html>
<html>
<head>
    <title>Task Manager</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <div class="navbar">
        <div class="navbar-left">
            <div class="user-menu-container">
                <span class="welcome-user" tabindex="0">Welcome, <?= htmlspecialchars($_SESSION['username']) ?>! &#9662;</span>
                <div class="user-dropdown">
                    <a href="#" id="account-settings-btn">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        <span>Account Settings</span>
                    </a>
                    <form action="logout.php" method="post" class="logout-form">
                        <input type="hidden" name="csrf_token" value="<?php echo htmlspecialchars($_SESSION['csrf_token']); ?>">
                        <button type="submit" class="logout-btn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                            <span>Logout</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
        <div class="navbar-center">
            <div class="filter-controls">
                <input type="search" id="search-box" placeholder="Search tasks...">
                <select id="category-filter">
                    <option value="all">All Categories</option>
                </select>
            </div>
        </div>
        <div class="navbar-right">
            <div class="nav-buttons">
                <button id="show-weekly-btn" class="view-toggle-btn active">Weekly</button>
                <button id="show-monthly-btn" class="view-toggle-btn">Monthly</button>
                <button id="add-task-btn" class="add-btn">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    Add Task
                </button>
            </div>
        </div>
    </div>

    <div id="main-content">
        <div id="weekly-view"></div>
        <div id="monthly-view" class="hidden"></div>
    </div>

    <div id="task-modal" class="modal hidden">
        <div class="modal-content">
            <span id="close-modal-btn" class="close-btn">&times;</span>
            <div id="modal-view-content"></div>
            <div id="modal-form-content" class="hidden">
                <form id="task-form">
                    <input type="hidden" name="id">
                    <input type="text" name="title" placeholder="Title" required>
                    <input type="text" name="category" placeholder="Category" list="category-suggestions">
                    <datalist id="category-suggestions"></datalist>
                    <textarea name="description" placeholder="Description"></textarea>
                    <input type="number" name="priority" placeholder="Priority (1-5)" min="1" max="5" value="1">
                    <input type="date" name="due_date" required>
                    <button type="submit">Save Task</button>
                </form>
            </div>
            <div id="modal-delete-confirmation" class="hidden">
                <p>Are you sure you want to delete this task?</p>
                <button id="confirm-delete-btn">Yes, Delete</button>
                <button id="cancel-delete-btn">Cancel</button>
            </div>
        </div>
    </div>
    <div id="account-settings-modal" class="modal hidden">
        <div class="modal-content">
            <span id="close-account-modal-btn" class="close-btn">&times;</span>
            <h2>Account Settings</h2>
            
            <div class="account-section">
                <h4>Change Username</h4>
                <form id="change-username-form">
                    <input type="text" name="new_username" placeholder="New Username" required>
                    <button type="submit">Save Username</button>
                </form>
            </div>
            
            <div class="account-section">
                <h4>Change Password</h4>
                <form id="change-password-form">
                    <input type="password" name="current_password" placeholder="Current Password" required>
                    <input type="password" name="new_password" placeholder="New Password" required>
                    <input type="password" name="confirm_password" placeholder="Confirm New Password" required>
                    <button type="submit">Save Password</button>
                </form>
            </div>

            <div class="account-section danger-zone">
                <h4>Danger Zone</h4>
                <p>This will permanently delete all of your tasks. This action cannot be undone.</p>
                <button id="delete-data-btn" class="danger-btn">Delete All My Data</button>
            </div>
        </div>
    </div>
    <script src="js/app.js"></script>
</body>
</html>