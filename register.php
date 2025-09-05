<?php
require 'php/db.php';
$error = ''; // Initialize the error variable

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username']);
    $password = $_POST['password'];
    $password_confirm = $_POST['password_confirm'];
    $fullname = trim($_POST['fullname']);

    // --- SERVER-SIDE VALIDATION ---
    if (empty($username) || empty($password) || empty($fullname)) {
        $error = "All fields are required.";
    } elseif ($password !== $password_confirm) {
        $error = "Passwords do not match.";
    } elseif (strlen($password) < 8) {
        $error = "Password must be at least 8 characters long.";
    } else {
        // --- IF VALIDATION PASSES, TRY TO INSERT ---
        $hashed_password = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO users (username, password, fullname) VALUES (?, ?, ?)");
        
        try {
            $stmt->execute([$username, $hashed_password, $fullname]);
            header("Location: login.php?status=registered"); // Go to login after success
            exit();
        } catch (PDOException $e) {
            // Check if it's a duplicate entry error
            if ($e->errorInfo[1] == 1062) {
                $error = "Username already taken.";
            } else {
                $error = "An error occurred. Please try again.";
            }
        }
    }
}
?>
<!DOCTYPE html>
<html>
<head>
    <title>Register</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
<div class="register-container">
    <h2>Register</h2>
    
    <?php if (!empty($error)): ?>
        <p class="error-message"><?php echo $error; ?></p>
    <?php endif; ?>

    <form id="register-form" method="post">
        <input id="username" name="username" placeholder="Username" required><br>
        <input id="password" name="password" type="password" placeholder="Password" required><br>
        <input id="password_confirm" name="password_confirm" type="password" placeholder="Confirm Password" required><br>
        <input id="fullname" name="fullname" placeholder="Full Name" required><br>
        <button type="submit">Register</button>
    </form>
    <a href="login.php">Back to Login</a>
</div>
<script src="js/app.js"></script>
</body>
</html>
