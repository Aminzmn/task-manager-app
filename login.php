<?php
session_start();
require 'php/db.php';

// Generate a CSRF token if one doesn't exist. This is your secret handshake.
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // 1. Verify the secret handshake (CSRF token)
    if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])) {
        // This ain't a legit request. Kick 'em out.
        $error = "Invalid request. Please try again.";
    } else {
        $username = $_POST['username'];
        $password = $_POST['password'];

        // 2. Basic validation. Don't accept empty junk.
        if (empty($username) || empty($password)) {
            $error = "Invalid credentials";
        } else {
            // 3. Prevent timing attacks
            $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            $password_ok = false;
            if ($user) {
                // User exists, verify the password
                $password_ok = password_verify($password, $user['password']);
            } else {
                // User doesn't exist. To prevent timing attacks, we still run a hash check
                // on a dummy password. The time it takes is now roughly the same.
                password_verify('a_very_long_and_secure_dummy_password', '$2y$10$thisisadummyhashthatwontmatch');
            }

            if ($password_ok) {
                // 4. Regenerate the session ID to prevent fixation attacks. New lock for a new guest.
                session_regenerate_id(true);

                $_SESSION['user_id'] = $user['id'];
                $_SESSION['username'] = $user['username'];
                header("Location: index.php");
                exit();
            } else {
                $error = "Invalid credentials";
            }
        }
    }
}
?>
<!DOCTYPE html>
<html>
<head>
    <title>Login</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
<div class="login-container">
    <h2>Login</h2>

    <?php if (!empty($error)): ?>
        <p class="error-message"><?php echo htmlspecialchars($error); ?></p>
    <?php endif; ?>

    <form method="post">
        <input type="hidden" name="csrf_token" value="<?php echo htmlspecialchars($_SESSION['csrf_token']); ?>">
        
        <input name="username" placeholder="Username" required><br>
        <input name="password" type="password" placeholder="Password" required><br>
        <button type="submit">Login</button>
    </form>
    <a href="register.php">Register</a>
</div>
</body>
</html>
