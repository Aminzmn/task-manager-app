# Dynamic Web-Based Task Manager

A full-stack task management application built with PHP and vanilla JavaScript. This project features a secure user authentication system, dynamic weekly and monthly calendar views, and real-time task management functionalities including search, filtering, and color-coded categorization.

## Features

* **Secure User Authentication:** Full login and registration system with password hashing and CSRF protection.
* **Interactive Calendar Views:** Dynamically generated weekly and monthly calendars that visualize task load.
* **Full CRUD Functionality:** Users can Create, Read, Update, and Delete tasks through a modal interface.
* **Dynamic Filtering & Search:** Instantly filter tasks by category or search by title, category, or description.
* **Account Management:** Users can change their username and password, and delete all their task data.

## Technologies Used

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
* **Backend:** PHP
* **Database:** MySQL

## Setup Instructions

1.  **Database:** Use the `Database/Setup.SQL` file to create the necessary tables in your MySQL database.
2.  **Configuration:** Create a `php/db.php` file and add your database connection credentials. This file is ignored by Git for security.
    ```php
    <?php
    $host = 'localhost';
    $db   = 'taskmanager';
    $user = 'your_username';
    $pass = 'your_password';

    try {
        $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    } catch (PDOException $e) {
        die("Database connection failed: " . $e->getMessage());
    }
    ?>
    ```
3.  **Run:** Place the project files on a PHP-enabled web server (like XAMPP or MAMP) and navigate to the `index.php` file in your browser.