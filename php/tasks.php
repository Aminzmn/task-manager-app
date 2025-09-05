<?php
session_start();
require 'db.php';
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

// All responses will be JSON, so set the header here once.
header('Content-Type: application/json');

$action = $_REQUEST['action'] ?? '';
$id = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);

switch ($action) {
    case 'add':
        $title = trim($_POST['title'] ?? '');
        $due_date = trim($_POST['due_date'] ?? '');
        
        if (empty($title) || empty($due_date)) {
            http_response_code(400);
            echo json_encode(['error' => 'Title and Due Date are required.']);
            exit();
        }

        $stmt = $pdo->prepare("INSERT INTO tasks (user_id, title, category, description, priority, due_date) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $_SESSION['user_id'],
            $title,
            $_POST['category'] ?? null,
            $_POST['description'] ?? null,
            $_POST['priority'] ?? 5,
            $due_date
        ]);
        http_response_code(201); // 201 Created is a more specific success code
        echo json_encode(['message' => 'Task added successfully', 'id' => $pdo->lastInsertId()]);
        break;

    case 'edit':
        $title = trim($_POST['title'] ?? '');
        $due_date = trim($_POST['due_date'] ?? '');

        if (!$id || empty($title) || empty($due_date)) {
            http_response_code(400);
            echo json_encode(['error' => 'ID, Title, and Due Date are required.']);
            exit();
        }

        $stmt = $pdo->prepare("UPDATE tasks SET title=?, category=?, description=?, priority=?, due_date=? WHERE id=? AND user_id=?");
        $stmt->execute([
            $title,
            $_POST['category'] ?? null,
            $_POST['description'] ?? null,
            $_POST['priority'] ?? 5,
            $due_date,
            $id,
            $_SESSION['user_id']
        ]);
        http_response_code(200); // 200 OK is standard for a successful update
        echo json_encode(['message' => 'Task updated successfully']);
        break;

    case 'delete':
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Task ID is required.']);
            exit();
        }
        $stmt = $pdo->prepare("DELETE FROM tasks WHERE id=? AND user_id=?");
        $stmt->execute([$id, $_SESSION['user_id']]);
        http_response_code(200);
        echo json_encode(['message' => 'Task deleted successfully']);
        break;

    case 'done':
        $is_done_raw = $_POST['is_done'] ?? '0';
        $is_done = ($is_done_raw === 'true' || $is_done_raw === '1') ? 1 : 0;
        $id = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);

        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Task ID is required.']);
            exit();
        }
        $stmt = $pdo->prepare("UPDATE tasks SET is_done = ? WHERE id=? AND user_id=?");
        $stmt->execute([$is_done, $id, $_SESSION['user_id']]);
        http_response_code(200);
        echo json_encode(['message' => 'Task status changed']);
        break;
    
    case 'list': 
        $stmt = $pdo->prepare("SELECT * FROM tasks WHERE user_id=?");
        $stmt->execute([$_SESSION['user_id']]);
        // This case was already correctly returning JSON, so it remains largely the same
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        break;
    
    default:
        http_response_code(400);
        echo json_encode(['error' => 'Invalid action specified.']);
        break;
}
?>