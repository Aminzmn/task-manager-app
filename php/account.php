<?php
session_start();
require 'db.php';
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

header('Content-Type: application/json');

$action = $_POST['action'] ?? '';
$user_id = $_SESSION['user_id'];

switch ($action) {
    case 'change_username':
        $new_username = trim($_POST['new_username'] ?? '');
        if (empty($new_username)) {
            http_response_code(400);
            echo json_encode(['error' => 'New username cannot be empty.']);
            exit();
        }
        
        $stmt = $pdo->prepare("UPDATE users SET username = ? WHERE id = ?");
        $stmt->execute([$new_username, $user_id]);
        $_SESSION['username'] = $new_username;
        echo json_encode(['message' => 'Username updated successfully.']);
        break;

    case 'change_password':
        $current_password = $_POST['current_password'] ?? '';
        $new_password = $_POST['new_password'] ?? '';

        $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $user = $stmt->fetch();

        if ($user && password_verify($current_password, $user['password'])) {
            $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
            $stmt->execute([$hashed_password, $user_id]);
            echo json_encode(['message' => 'Password updated successfully.']);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'Incorrect current password.']);
        }
        break;

    case 'delete_all_data':
        $stmt = $pdo->prepare("DELETE FROM tasks WHERE user_id = ?");
        $stmt->execute([$user_id]);
        echo json_encode(['message' => 'All task data has been deleted.']);
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => 'Invalid action.']);
        break;
}
?>