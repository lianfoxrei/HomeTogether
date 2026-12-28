-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: hometogether_db
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `album_media`
--

LOCK TABLES `album_media` WRITE;
/*!40000 ALTER TABLE `album_media` DISABLE KEYS */;
/*!40000 ALTER TABLE `album_media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT  IGNORE INTO `audit_logs` (`id`, `actor_user_id`, `scope_type`, `scope_id`, `action`, `entity_type`, `entity_id`, `before_data`, `after_data`, `reason`, `result`, `created_at`) VALUES (1,5,'USER',5,'AUTH_LOGIN_SUCCESS','USER_SESSION',1,NULL,NULL,NULL,'SUCCESS','2026-12-17 07:26:37.878'),(2,5,'USER',5,'AUTH_LOGIN_SUCCESS','USER_SESSION',2,NULL,NULL,NULL,'SUCCESS','2026-12-17 07:53:51.767'),(3,5,'USER',5,'AUTH_LOGOUT','USER_SESSION',2,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:04:29.498'),(4,5,'USER',5,'AUTH_LOGIN_SUCCESS','USER_SESSION',3,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:04:36.393'),(5,5,'FAMILY',1,'FAMILY_CREATED','FAMILY',1,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:15:52.761'),(6,5,'FAMILY',2,'FAMILY_CREATED','FAMILY',2,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:15:57.154'),(7,5,'FAMILY',1,'FAMILY_INVITE_LINK_CREATED','FAMILY_INVITE_LINK',1,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:58:10.501'),(8,5,'USER',5,'AUTH_LOGOUT','USER_SESSION',3,NULL,NULL,NULL,'SUCCESS','2026-12-17 08:59:08.857'),(9,6,'USER',6,'AUTH_REGISTER','USER',6,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:00:52.760'),(10,6,'USER',6,'AUTH_EMAIL_VERIFIED','USER',6,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:01:05.215'),(11,6,'USER',6,'AUTH_LOGIN_SUCCESS','USER_SESSION',4,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:01:24.268'),(12,6,'USER',6,'AUTH_LOGOUT','USER_SESSION',4,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:02:04.679'),(13,5,'USER',5,'AUTH_LOGIN_SUCCESS','USER_SESSION',5,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:02:10.525'),(14,5,'FAMILY',1,'FAMILY_INVITE_LINK_REVOKED','FAMILY_INVITE_LINK',1,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:35:31.924'),(15,5,'FAMILY',1,'FINANCE_CATEGORY_CREATED','FINANCE_CATEGORY',10,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:35:53.439'),(16,5,'FAMILY',1,'FINANCE_CATEGORY_DELETED','FINANCE_CATEGORY',10,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:35:56.381'),(17,5,'USER',5,'AUTH_LOGIN_SUCCESS','USER_SESSION',6,NULL,NULL,NULL,'SUCCESS','2026-12-17 09:52:18.627'),(18,11,'FAMILY',5,'FAMILY_CREATED','FAMILY',5,NULL,NULL,'Khởi tạo Gia đình Nguyễn Minh','SUCCESS','2026-12-17 10:07:40.670'),(19,11,'FAMILY',5,'FAMILY_MEMBER_JOINED','FAMILY_MEMBER',12,NULL,NULL,'Trần Thị Lan tham gia gia đình','SUCCESS','2026-12-17 10:07:40.672'),(20,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',7,NULL,NULL,NULL,'SUCCESS','2026-12-17 10:07:44.577'),(23,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',8,NULL,NULL,NULL,'SUCCESS','2026-12-17 10:20:36.608'),(24,11,'FAMILY',5,'FAMILY_ROLE_CHANGED','FAMILY_MEMBER',13,NULL,NULL,'VIEWER->MEMBER','SUCCESS','2026-12-17 10:20:49.369'),(25,11,'FAMILY',5,'FAMILY_ROLE_CHANGED','FAMILY_MEMBER',13,NULL,NULL,'MEMBER->VIEWER','SUCCESS','2026-12-17 10:20:51.003'),(26,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',9,NULL,NULL,NULL,'SUCCESS','2026-12-17 10:22:41.499'),(27,11,'USER',11,'AUTH_LOGOUT','USER_SESSION',8,NULL,NULL,NULL,'SUCCESS','2026-12-17 10:24:31.560'),(28,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',10,NULL,NULL,NULL,'SUCCESS','2026-12-17 11:54:52.945'),(29,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 11:58:41.578'),(30,11,'USER',11,'USER_PROFILE_UPDATED','USER',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 11:59:18.138'),(31,11,'USER',11,'USER_PROFILE_UPDATED','USER',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 11:59:20.386'),(32,11,'FAMILY',5,'FINANCE_TRANSACTION_DELETED','FINANCE_TRANSACTION',12,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:00:04.574'),(33,11,'FAMILY',5,'FINANCE_CATEGORY_CREATED','FINANCE_CATEGORY',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:00:19.787'),(34,11,'FAMILY',5,'FINANCE_TRANSACTION_CREATED','FINANCE_TRANSACTION',13,NULL,NULL,'INCOME','SUCCESS','2026-12-17 12:00:33.807'),(35,11,'FAMILY',5,'FINANCE_CATEGORY_DELETED','FINANCE_CATEGORY',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:00:51.005'),(36,11,'FAMILY',5,'FAMILY_TASK_DELETED','FAMILY_TASK',4,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:02:50.888'),(37,11,'FAMILY',5,'FINANCE_TRANSACTION_DELETED','FINANCE_TRANSACTION',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:02:57.844'),(38,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',10,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:09:47.735'),(39,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',9,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:09:49.339'),(40,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',7,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:09:50.380'),(41,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',12,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.445'),(42,11,'FAMILY',5,'FINANCE_CATEGORY_CREATED','FINANCE_CATEGORY',12,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.706'),(43,11,'FAMILY',5,'FINANCE_CATEGORY_HARD_DELETED','FINANCE_CATEGORY',12,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.742'),(44,11,'FAMILY',5,'FINANCE_CATEGORY_CREATED','FINANCE_CATEGORY',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.775'),(45,11,'FAMILY',5,'FINANCE_TRANSACTION_CREATED','FINANCE_TRANSACTION',14,NULL,NULL,'EXPENSE','SUCCESS','2026-12-17 12:11:25.825'),(46,11,'FAMILY',5,'FINANCE_CATEGORY_SOFT_DELETED','FINANCE_CATEGORY',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.852'),(47,11,'FAMILY',5,'FINANCE_CATEGORY_RESTORED','FINANCE_CATEGORY',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.897'),(48,11,'FAMILY',5,'FINANCE_TRANSACTION_DELETED','FINANCE_TRANSACTION',14,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:25.931'),(49,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:33.741'),(50,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',12,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:43.784'),(51,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:11:44.624'),(52,11,'USER',11,'AUTH_PASSWORD_CHANGED','USER',11,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:13:50.928'),(53,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',14,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:14:15.586'),(54,11,'FAMILY',5,'FAMILY_ADMIN_TRANSFERRED','FAMILY_MEMBER',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:14:53.012'),(55,11,'FAMILY',5,'FAMILY_OWNER_TRANSFERRED','FAMILY',5,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:15:05.300'),(56,11,'USER',11,'AUTH_SESSION_REVOKED','USER_SESSION',13,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:16:00.016'),(57,11,'USER',11,'AUTH_LOGOUT','USER_SESSION',14,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:16:14.055'),(58,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',15,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:16:24.004'),(59,11,'FAMILY',7,'FAMILY_CREATED','FAMILY',7,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:16:47.717'),(60,11,'FAMILY',5,'FINANCE_TRANSACTION_CREATED','FINANCE_TRANSACTION',15,NULL,NULL,'EXPENSE','SUCCESS','2026-12-17 12:16:57.241'),(61,11,'USER',11,'AUTH_LOGOUT','USER_SESSION',15,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:27:44.595'),(62,11,'FAMILY',5,'FINANCE_BUDGET_CREATED','FAMILY_BUDGET',5,NULL,NULL,'Thiết lập ngân sách tháng hiện tại','SUCCESS','2026-12-17 12:33:08.744'),(63,11,'FAMILY',5,'FINANCE_CATEGORY_SOFT_DELETED','FINANCE_CATEGORY',5,NULL,NULL,'Ẩn danh mục Đồ chơi cũ (có thể khôi phục)','SUCCESS','2026-12-17 12:33:08.746'),(64,11,'USER',11,'AUTH_LOGIN_SUCCESS','USER_SESSION',16,NULL,NULL,NULL,'SUCCESS','2026-12-17 12:33:25.475');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `event_participants`
--

LOCK TABLES `event_participants` WRITE;
/*!40000 ALTER TABLE `event_participants` DISABLE KEYS */;
/*!40000 ALTER TABLE `event_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `families`
--

LOCK TABLES `families` WRITE;
/*!40000 ALTER TABLE `families` DISABLE KEYS */;
INSERT  IGNORE INTO `families` (`id`, `name`, `description`, `avatar_url`, `created_by`, `default_representative_user_id`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES (1,'ll',NULL,NULL,5,5,'ACTIVE','2026-12-17 08:15:52.695','2026-12-17 08:15:52.695',NULL),(2,'lll',NULL,NULL,5,5,'ACTIVE','2026-12-17 08:15:57.145','2026-12-17 08:15:57.145',NULL),(5,'Gia đình Nguyễn Minh','Tổ ấm nhỏ của Minh, Lan và bé An tại Hà Nội.',NULL,11,11,'ACTIVE','2026-12-17 10:07:40.520','2026-12-17 10:07:40.520',NULL),(6,'Gia đình Nguyễn Hùng','Gia đình anh Hùng tại Đà Nẵng.',NULL,14,14,'ACTIVE','2026-12-17 10:07:40.529','2026-12-17 10:07:40.529',NULL),(7,'22','2',NULL,11,11,'ACTIVE','2026-12-17 12:16:47.706','2026-12-17 12:16:47.706',NULL),(8,'Gia đình Ngoại Trần','Không gian chung bên ngoại của Lan và Minh tại Hải Phòng.',NULL,12,12,'ACTIVE','2026-12-17 12:33:08.591','2026-12-17 12:33:08.591',NULL),(9,'Gia đình Lê Tuấn','Gia đình nhỏ của anh Tuấn tại TP.HCM.',NULL,16,16,'ACTIVE','2026-12-17 12:33:08.597','2026-12-17 12:33:08.597',NULL);
/*!40000 ALTER TABLE `families` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_budgets`
--

LOCK TABLES `family_budgets` WRITE;
/*!40000 ALTER TABLE `family_budgets` DISABLE KEYS */;
INSERT  IGNORE INTO `family_budgets` (`id`, `family_id`, `category_id`, `name`, `limit_amount`, `warning_percent`, `start_date`, `end_date`, `status`, `created_by`, `created_at`, `updated_at`) VALUES (4,5,4,'Ngân sách ăn uống & siêu thị',8000000.00,80.00,'2026-12-01','2026-12-31','ACTIVE',11,'2026-12-17 10:07:40.574','2026-12-17 10:07:40.574'),(5,5,5,'Ngân sách hóa đơn sinh hoạt',3000000.00,80.00,'2026-12-01','2026-12-31','ACTIVE',11,'2026-12-17 10:07:40.576','2026-12-17 10:07:40.576'),(6,5,6,'Ngân sách giáo dục cho An',4500000.00,80.00,'2026-12-01','2026-12-31','ACTIVE',11,'2026-12-17 10:07:40.578','2026-12-17 10:07:40.578'),(7,5,15,'Ngân sách hiếu hỉ & quà tặng',3000000.00,80.00,'2026-12-01','2026-12-31','ACTIVE',11,'2026-12-17 12:33:08.640','2026-12-17 12:33:08.640'),(8,5,14,'Ngân sách ngoại khóa cho An',2000000.00,80.00,'2026-12-01','2026-12-31','ACTIVE',12,'2026-12-17 12:33:08.642','2026-12-17 12:33:08.642');
/*!40000 ALTER TABLE `family_budgets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_events`
--

LOCK TABLES `family_events` WRITE;
/*!40000 ALTER TABLE `family_events` DISABLE KEYS */;
INSERT  IGNORE INTO `family_events` (`id`, `family_id`, `title`, `description`, `location`, `start_at`, `end_at`, `all_day`, `created_by`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES (4,5,'Họp mặt gia đình cuối tuần','Ăn trưa cùng ông bà nội và gia đình anh Hùng','Nhà ông bà nội','2026-12-20 10:07:40.471','2026-12-20 13:07:40.471',0,11,'ACTIVE','2026-12-17 10:07:40.588','2026-12-17 10:07:40.588',NULL),(5,5,'Khám sức khỏe định kỳ cho ông bà','Đưa ông bà đi kiểm tra sức khỏe tổng quát buổi sáng','Bệnh viện Đại học Y','2026-12-24 10:07:40.471','2026-12-24 12:07:40.471',0,12,'ACTIVE','2026-12-17 10:07:40.592','2026-12-17 10:07:40.592',NULL),(6,5,'Sinh nhật bé An','Tổ chức tiệc nhỏ ấm cúng tại nhà','Tại nhà','2026-12-31 10:07:40.471','2026-12-31 14:07:40.471',0,12,'ACTIVE','2026-12-17 10:07:40.593','2026-12-17 10:07:40.593',NULL),(7,5,'Họp phụ huynh cuối kỳ của An','Gặp cô giáo chủ nhiệm lớp 8A2','Trường THCS Chu Văn An','2026-12-22 12:33:07.395','2026-12-22 14:33:07.395',0,11,'ACTIVE','2026-12-17 12:33:08.651','2026-12-17 12:33:08.651',NULL),(8,5,'Kỷ niệm 12 năm ngày cưới','Đặt bàn tối tại nhà hàng ven hồ Tây','Hồ Tây, Hà Nội','2027-01-07 12:33:07.395','2027-01-07 15:33:07.395',0,12,'ACTIVE','2026-12-17 12:33:08.653','2026-12-17 12:33:08.653',NULL),(9,5,'Đưa cả nhà về quê thăm ông bà ngoại','Đi tàu sáng thứ 7 về Hải Phòng','Hải Phòng','2027-01-14 12:33:07.395','2027-01-15 12:33:07.395',0,11,'ACTIVE','2026-12-17 12:33:08.655','2026-12-17 12:33:08.655',NULL),(10,8,'Lễ mừng thọ bà ngoại 70 tuổi','Đặt cỗ 4 mâm tại nhà hàng','Hải Phòng','2027-01-04 12:33:07.395','2027-01-04 16:33:07.395',0,12,'ACTIVE','2026-12-17 12:33:08.657','2026-12-17 12:33:08.657',NULL);
/*!40000 ALTER TABLE `family_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_invitations`
--

LOCK TABLES `family_invitations` WRITE;
/*!40000 ALTER TABLE `family_invitations` DISABLE KEYS */;
/*!40000 ALTER TABLE `family_invitations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_invite_links`
--

LOCK TABLES `family_invite_links` WRITE;
/*!40000 ALTER TABLE `family_invite_links` DISABLE KEYS */;
INSERT  IGNORE INTO `family_invite_links` (`id`, `family_id`, `created_by`, `token_hash`, `max_uses`, `used_count`, `expires_at`, `revoked_at`, `revoked_by`, `created_at`) VALUES (1,1,5,'8ca489bf391720b03a905d7fa84d8bc8ca255b9bfa79e29a0e9dcc805d413f1a',1,0,'2026-12-24 08:58:10.490','2026-12-17 09:35:31.892',5,'2026-12-17 08:58:10.491');
/*!40000 ALTER TABLE `family_invite_links` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_join_requests`
--

LOCK TABLES `family_join_requests` WRITE;
/*!40000 ALTER TABLE `family_join_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `family_join_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_members`
--

LOCK TABLES `family_members` WRITE;
/*!40000 ALTER TABLE `family_members` DISABLE KEYS */;
INSERT  IGNORE INTO `family_members` (`id`, `family_id`, `user_id`, `role`, `is_admin`, `status`, `joined_at`, `left_at`, `created_at`, `updated_at`) VALUES (1,1,5,'OWNER',1,'ACTIVE','2026-12-17 08:15:52.744',NULL,'2026-12-17 08:15:52.744','2026-12-17 08:15:52.744'),(2,2,5,'OWNER',1,'ACTIVE','2026-12-17 08:15:57.149',NULL,'2026-12-17 08:15:57.149','2026-12-17 08:15:57.149'),(7,5,11,'MEMBER',0,'ACTIVE','2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.523','2026-12-17 12:15:05.295'),(8,5,12,'OWNER',0,'ACTIVE','2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.526','2026-12-17 12:15:05.301'),(9,5,13,'ADMIN',1,'ACTIVE','2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.528','2026-12-17 12:14:53.014'),(10,6,14,'OWNER',1,'ACTIVE','2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.531','2026-12-17 10:07:40.531'),(11,7,11,'OWNER',1,'ACTIVE','2026-12-17 12:16:47.713',NULL,'2026-12-17 12:16:47.713','2026-12-17 12:16:47.713'),(12,6,15,'MEMBER',0,'ACTIVE','2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.587','2026-12-17 12:33:08.587'),(13,8,12,'OWNER',1,'ACTIVE','2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.593','2026-12-17 12:33:08.593'),(14,8,11,'MEMBER',0,'ACTIVE','2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.595','2026-12-17 12:33:08.595'),(15,9,16,'OWNER',1,'ACTIVE','2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.599','2026-12-17 12:33:08.599');
/*!40000 ALTER TABLE `family_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_role_histories`
--

LOCK TABLES `family_role_histories` WRITE;
/*!40000 ALTER TABLE `family_role_histories` DISABLE KEYS */;
INSERT  IGNORE INTO `family_role_histories` (`id`, `family_id`, `user_id`, `old_role`, `new_role`, `changed_by`, `reason`, `created_at`) VALUES (1,1,5,NULL,'OWNER',5,'Family created','2026-12-17 08:15:52.748'),(2,2,5,NULL,'OWNER',5,'Family created','2026-12-17 08:15:57.151'),(3,5,13,'VIEWER','MEMBER',11,NULL,'2026-12-17 10:20:49.365'),(4,5,13,'MEMBER','VIEWER',11,NULL,'2026-12-17 10:20:51.001'),(5,5,11,'OWNER','OWNER',11,'Transferred ADMIN','2026-12-17 12:14:53.007'),(6,5,13,'VIEWER','ADMIN',11,NULL,'2026-12-17 12:14:53.011'),(7,5,11,'OWNER','MEMBER',11,'Transferred OWNER','2026-12-17 12:15:05.297'),(8,5,12,'MEMBER','OWNER',11,NULL,'2026-12-17 12:15:05.299'),(9,7,11,NULL,'OWNER',11,'Family created','2026-12-17 12:16:47.715');
/*!40000 ALTER TABLE `family_role_histories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_settings`
--

LOCK TABLES `family_settings` WRITE;
/*!40000 ALTER TABLE `family_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `family_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `family_tasks`
--

LOCK TABLES `family_tasks` WRITE;
/*!40000 ALTER TABLE `family_tasks` DISABLE KEYS */;
INSERT  IGNORE INTO `family_tasks` (`id`, `family_id`, `title`, `description`, `assigned_to`, `created_by`, `due_at`, `status`, `completed_at`, `created_at`, `updated_at`, `deleted_at`) VALUES (4,5,'Kiểm tra bảo dưỡng xe máy & điều hòa','Gọi thợ vệ sinh 2 máy lạnh trước mùa nóng',11,11,'2026-12-19 10:07:40.471','IN_PROGRESS',NULL,'2026-12-17 10:07:40.596','2026-12-17 12:02:50.899','2026-12-17 12:02:50.884'),(5,5,'Đặt bánh kem sinh nhật cho An','Chọn mẫu bánh chủ đề vũ trụ',12,12,'2026-12-27 10:07:40.471','TODO',NULL,'2026-12-17 10:07:40.598','2026-12-17 10:07:40.598',NULL),(6,5,'Tổng hợp ảnh chuyến đi Tết để tạo album','Lọc ảnh đẹp và tải lên mục Ký ức',11,12,'2026-12-16 10:07:40.471','COMPLETED','2026-12-17 10:07:40.599','2026-12-17 10:07:40.600','2026-12-17 10:07:40.600',NULL),(7,5,'Đóng tiền học phí học kỳ II cho An','Chuyển khoản qua cổng nhà trường trước ngày 25',11,12,'2026-12-21 12:33:07.395','TODO',NULL,'2026-12-17 12:33:08.659','2026-12-17 12:33:08.659',NULL),(8,5,'Chuẩn bị hành lý về quê Hải Phòng','Mang thuốc bổ và áo ấm cho ông bà',12,11,'2026-12-29 12:33:07.395','TODO',NULL,'2026-12-17 12:33:08.661','2026-12-17 12:33:08.661',NULL),(9,5,'Sửa vòi nước rửa bát bị rỉ','Mua ron cao su thay mới',11,11,'2026-12-18 12:33:07.395','IN_PROGRESS',NULL,'2026-12-17 12:33:08.663','2026-12-17 12:33:08.663',NULL),(10,5,'Dọn tủ quần áo mùa đông','Phân loại đồ cũ để quyên góp',12,12,'2026-12-14 12:33:07.395','COMPLETED','2026-12-17 12:33:08.665','2026-12-17 12:33:08.665','2026-12-17 12:33:08.665',NULL),(11,5,'Đặt vé xem phim cuối tuần (đã đổi lịch)','Chuyển sang tuần sau vì An có lịch thi thử',11,11,'2026-12-15 12:33:07.395','CANCELLED',NULL,'2026-12-17 12:33:08.666','2026-12-17 12:33:08.666',NULL);
/*!40000 ALTER TABLE `family_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `finance_categories`
--

LOCK TABLES `finance_categories` WRITE;
/*!40000 ALTER TABLE `finance_categories` DISABLE KEYS */;
INSERT  IGNORE INTO `finance_categories` (`id`, `family_id`, `name`, `type`, `source`, `icon`, `is_active`, `created_by`, `created_at`, `updated_at`) VALUES (1,NULL,'Lương','INCOME','SYSTEM','briefcase',1,NULL,'2026-12-17 08:45:37.442','2026-12-17 08:45:37.442'),(2,NULL,'Thưởng','INCOME','SYSTEM','gift',1,NULL,'2026-12-17 08:45:37.487','2026-12-17 08:45:37.487'),(3,NULL,'Thu nhập khác','INCOME','SYSTEM','coins',1,NULL,'2026-12-17 08:45:37.491','2026-12-17 08:45:37.491'),(4,NULL,'Ăn uống','EXPENSE','SYSTEM','utensils',1,NULL,'2026-12-17 08:45:37.493','2026-12-17 08:45:37.493'),(5,NULL,'Điện nước & Sinh hoạt','EXPENSE','SYSTEM','zap',1,NULL,'2026-12-17 08:45:37.496','2026-12-17 08:45:37.496'),(6,NULL,'Học tập','EXPENSE','SYSTEM','book-open',1,NULL,'2026-12-17 08:45:37.497','2026-12-17 08:45:37.497'),(7,NULL,'Y tế & Sức khỏe','EXPENSE','SYSTEM','heart-pulse',1,NULL,'2026-12-17 08:45:37.500','2026-12-17 08:45:37.500'),(8,NULL,'Mua sắm','EXPENSE','SYSTEM','shopping-bag',1,NULL,'2026-12-17 08:45:37.502','2026-12-17 08:45:37.502'),(9,NULL,'Chi tiêu khác','EXPENSE','SYSTEM','receipt',1,NULL,'2026-12-17 08:45:37.505','2026-12-17 08:45:37.505'),(10,1,'sss','INCOME','CUSTOM',NULL,0,5,'2026-12-17 09:35:53.429','2026-12-17 09:35:56.384'),(11,5,'k','INCOME','CUSTOM',NULL,0,11,'2026-12-17 12:00:19.782','2026-12-17 12:00:51.009'),(13,5,'Test Used Cat','EXPENSE','CUSTOM',NULL,1,11,'2026-12-17 12:11:25.773','2026-12-17 12:11:25.899'),(14,5,'Học thêm & ngoại khóa','EXPENSE','CUSTOM',NULL,1,11,'2026-12-17 12:33:08.601','2026-12-17 12:33:08.601'),(15,5,'Quỹ hiếu hỉ & quà tặng','EXPENSE','CUSTOM',NULL,1,11,'2026-12-17 12:33:08.604','2026-12-17 12:33:08.604'),(16,5,'Thú cưng (chưa có giao dịch)','EXPENSE','CUSTOM',NULL,1,11,'2026-12-17 12:33:08.606','2026-12-17 12:33:08.606'),(17,5,'Đồ chơi cũ (đã ẩn)','EXPENSE','CUSTOM',NULL,0,11,'2026-12-17 12:33:08.609','2026-12-17 12:33:08.609');
/*!40000 ALTER TABLE `finance_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `finance_transactions`
--

LOCK TABLES `finance_transactions` WRITE;
/*!40000 ALTER TABLE `finance_transactions` DISABLE KEYS */;
INSERT  IGNORE INTO `finance_transactions` (`id`, `family_id`, `category_id`, `created_by`, `type`, `amount`, `title`, `description`, `transaction_date`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES (7,5,1,11,'INCOME',28000000.00,'Lương tháng của Minh','Chuyển khoản lương tháng này','2026-12-02','ACTIVE','2026-12-17 10:07:40.559','2026-12-17 10:07:40.559',NULL),(8,5,1,12,'INCOME',19500000.00,'Lương tháng của Lan','Thu nhập chính tháng này','2026-12-03','ACTIVE','2026-12-17 10:07:40.562','2026-12-17 10:07:40.562',NULL),(9,5,4,12,'EXPENSE',4850000.00,'Đi chợ & siêu thị tuần 1–2','Thực phẩm tươi, rau củ và sữa cho bé An','2026-12-05','ACTIVE','2026-12-17 10:07:40.564','2026-12-17 10:07:40.564',NULL),(10,5,5,11,'EXPENSE',2150000.00,'Tiền điện, nước & Internet','Thanh toán hóa đơn định kỳ','2026-12-07','ACTIVE','2026-12-17 10:07:40.567','2026-12-17 10:07:40.567',NULL),(11,5,6,12,'EXPENSE',3200000.00,'Học phí tiếng Anh cho An','Khóa giao tiếp cuối tuần','2026-12-09','ACTIVE','2026-12-17 10:07:40.569','2026-12-17 10:07:40.569',NULL),(12,5,4,11,'EXPENSE',1450000.00,'Bữa tối cuối tuần cả nhà','Kỷ niệm bé An đạt điểm 10 Toán','2026-12-17','ACTIVE','2026-12-17 10:07:40.572','2026-12-17 12:00:04.578','2026-12-17 12:00:04.572'),(13,5,11,11,'INCOME',5.00,'kk',NULL,'2026-12-17','ACTIVE','2026-12-17 12:00:33.803','2026-12-17 12:02:57.846','2026-12-17 12:02:57.844'),(14,5,13,11,'EXPENSE',10000.00,'Test Tx',NULL,'2026-12-17','ACTIVE','2026-12-17 12:11:25.821','2026-12-17 12:11:25.932','2026-12-17 12:11:25.930'),(15,5,13,11,'EXPENSE',2.00,'2',NULL,'2026-12-17','ACTIVE','2026-12-17 12:16:57.233','2026-12-17 12:16:57.233',NULL),(16,5,1,11,'INCOME',6500000.00,'Thưởng dự án quý','Thưởng hoàn thành vượt tiến độ','2026-12-11','ACTIVE','2026-12-17 12:33:08.616','2026-12-17 12:33:08.616',NULL),(17,5,1,12,'INCOME',3200000.00,'Thu nhập bán hàng online','Lợi nhuận tháng này','2026-12-13','ACTIVE','2026-12-17 12:33:08.618','2026-12-17 12:33:08.618',NULL),(18,5,4,12,'EXPENSE',2450000.00,'Đi siêu thị WinMart cuối tuần','Thịt cá, trái cây nhập khẩu và đồ khô','2026-12-12','ACTIVE','2026-12-17 12:33:08.620','2026-12-17 12:33:08.620',NULL),(19,5,5,11,'EXPENSE',980000.00,'Phí quản lý chung cư & gửi xe','Đóng phí tháng hiện tại','2026-12-10','ACTIVE','2026-12-17 12:33:08.621','2026-12-17 12:33:08.621',NULL),(20,5,14,12,'EXPENSE',1800000.00,'Học bơi & bóng rổ cho bé An','Học phí tháng','2026-12-08','ACTIVE','2026-12-17 12:33:08.624','2026-12-17 12:33:08.624',NULL),(21,5,15,11,'EXPENSE',2500000.00,'Quà mừng thọ bà ngoại','Mua yến sào và hoa tươi','2026-12-14','ACTIVE','2026-12-17 12:33:08.626','2026-12-17 12:33:08.626',NULL),(22,5,4,11,'EXPENSE',1200000.00,'Cà phê & ăn sáng cuối tuần','Cả nhà đi ăn phở và cà phê','2026-12-15','ACTIVE','2026-12-17 12:33:08.628','2026-12-17 12:33:08.628',NULL),(23,5,15,12,'EXPENSE',1000000.00,'Mừng cưới đồng nghiệp','Phong bì mừng cưới cuối tuần','2026-12-16','ACTIVE','2026-12-17 12:33:08.631','2026-12-17 12:33:08.631',NULL),(24,5,1,11,'INCOME',27500000.00,'Lương tháng trước của Minh','Lương cơ bản','2026-11-03','ACTIVE','2026-12-17 12:33:08.633','2026-12-17 12:33:08.633',NULL),(25,5,1,12,'INCOME',19000000.00,'Lương tháng trước của Lan','Lương cơ bản','2026-11-03','ACTIVE','2026-12-17 12:33:08.635','2026-12-17 12:33:08.635',NULL),(26,5,4,12,'EXPENSE',6800000.00,'Chi tiêu thực phẩm tháng trước','Tổng hợp đi chợ cả tháng','2026-11-16','ACTIVE','2026-12-17 12:33:08.637','2026-12-17 12:33:08.637',NULL),(27,5,5,11,'EXPENSE',2850000.00,'Hóa đơn điện nước tháng trước','Điện, nước, mạng','2026-11-11','ACTIVE','2026-12-17 12:33:08.638','2026-12-17 12:33:08.638',NULL),(28,8,1,12,'INCOME',10000000.00,'Góp quỹ biếu ông bà ngoại','Lan & Minh đóng góp tháng này','2026-12-04','ACTIVE','2026-12-17 12:33:08.648','2026-12-17 12:33:08.648',NULL),(29,8,4,12,'EXPENSE',3200000.00,'Mua sữa và thuốc bổ cho ông bà','Hiệu thuốc Long Châu','2026-12-06','ACTIVE','2026-12-17 12:33:08.649','2026-12-17 12:33:08.649',NULL);
/*!40000 ALTER TABLE `finance_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogies`
--

LOCK TABLES `genealogies` WRITE;
/*!40000 ALTER TABLE `genealogies` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogies` (`id`, `name`, `description`, `created_by`, `owner_user_id`, `status`, `inactivity_threshold_days`, `owner_last_active_at`, `inactivity_reminder_75_sent_at`, `inactivity_reminder_85_sent_at`, `inactivity_reminder_90_sent_at`, `created_at`, `updated_at`, `deleted_at`) VALUES (2,'Gia phả dòng họ Nguyễn','Lưu giữ cội nguồn và kết nối các thế hệ con cháu dòng họ Nguyễn.',11,11,'ACTIVE',90,'2026-12-17 10:07:40.611',NULL,NULL,NULL,'2026-12-17 10:07:40.611','2026-12-17 10:07:40.611',NULL);
/*!40000 ALTER TABLE `genealogies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_branch_persons`
--

LOCK TABLES `genealogy_branch_persons` WRITE;
/*!40000 ALTER TABLE `genealogy_branch_persons` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_branch_persons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_branches`
--

LOCK TABLES `genealogy_branches` WRITE;
/*!40000 ALTER TABLE `genealogy_branches` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_branches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_events`
--

LOCK TABLES `genealogy_events` WRITE;
/*!40000 ALTER TABLE `genealogy_events` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_events` (`id`, `genealogy_id`, `title`, `description`, `event_type`, `event_date`, `location`, `created_by`, `created_at`, `updated_at`, `deleted_at`) VALUES (1,2,'Lễ giỗ tổ dòng họ Nguyễn','Tập trung dâng hương và ăn cơm thân mật tại nhà thờ họ.','MEMORIAL','2027-02-17','Nhà thờ họ Nguyễn, Nam Định',11,'2026-12-17 12:33:08.716','2026-12-17 12:33:08.716',NULL),(2,2,'Họp mặt đầu xuân đại gia đình','Tổng kết quỹ khuyến học và trao thưởng cho các cháu đạt học sinh giỏi.','REUNION','2027-04-17','Hà Nội',14,'2026-12-17 12:33:08.720','2026-12-17 12:33:08.720',NULL),(3,2,'Lễ mừng thọ ông nội 72 tuổi','Các gia đình con cháu cùng tổ chức tiệc ấm cúng.','CELEBRATION','2027-01-26','Hà Nội',11,'2026-12-17 12:33:08.721','2026-12-17 12:33:08.721',NULL);
/*!40000 ALTER TABLE `genealogy_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_families`
--

LOCK TABLES `genealogy_families` WRITE;
/*!40000 ALTER TABLE `genealogy_families` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_families` (`id`, `genealogy_id`, `family_id`, `representative_user_id`, `relationship_label`, `linked_by`, `linked_at`, `unlinked_at`, `status`, `created_at`) VALUES (3,2,5,11,'Bên nội (Chi thứ 2)',11,'2026-12-17 10:07:40.614',NULL,'ACTIVE','2026-12-17 10:07:40.614'),(4,2,6,14,'Bên nội (Chi trưởng)',11,'2026-12-17 10:07:40.615',NULL,'ACTIVE','2026-12-17 10:07:40.615');
/*!40000 ALTER TABLE `genealogy_families` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_family_members`
--

LOCK TABLES `genealogy_family_members` WRITE;
/*!40000 ALTER TABLE `genealogy_family_members` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_family_members` (`id`, `genealogy_family_id`, `user_id`, `role`, `status`, `assigned_at`, `revoked_at`, `created_at`) VALUES (5,3,11,'ADMIN','ACTIVE','2026-12-17 10:07:40.618',NULL,'2026-12-17 10:07:40.618'),(6,3,12,'EDITOR','ACTIVE','2026-12-17 10:07:40.620',NULL,'2026-12-17 10:07:40.620'),(7,3,13,'VIEWER','ACTIVE','2026-12-17 10:07:40.621',NULL,'2026-12-17 10:07:40.621'),(8,4,14,'ADMIN','ACTIVE','2026-12-17 10:07:40.622',NULL,'2026-12-17 10:07:40.622'),(9,4,15,'EDITOR','ACTIVE','2026-12-17 12:33:08.733',NULL,'2026-12-17 12:33:08.733');
/*!40000 ALTER TABLE `genealogy_family_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_invitations`
--

LOCK TABLES `genealogy_invitations` WRITE;
/*!40000 ALTER TABLE `genealogy_invitations` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_invitations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_invite_links`
--

LOCK TABLES `genealogy_invite_links` WRITE;
/*!40000 ALTER TABLE `genealogy_invite_links` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_invite_links` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_link_requests`
--

LOCK TABLES `genealogy_link_requests` WRITE;
/*!40000 ALTER TABLE `genealogy_link_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_link_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_notes`
--

LOCK TABLES `genealogy_notes` WRITE;
/*!40000 ALTER TABLE `genealogy_notes` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_notes` (`id`, `genealogy_id`, `person_id`, `title`, `content`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at`) VALUES (2,2,8,'Tiểu sử ông nội','Ông từng công tác trong ngành giáo dục hơn 35 năm tại Nam Định và Hà Nội, luôn căn dặn con cháu giữ gìn tình cảm gia đình.',11,NULL,'2026-12-17 10:07:40.651','2026-12-17 10:07:40.651',NULL),(3,2,15,'Công đức lập nhà thờ họ','Cụ Khang là người khởi xướng và gìn giữ cuốn gia phả viết tay đầu tiên của chi họ từ năm 1978.',11,NULL,'2026-12-17 12:33:08.711','2026-12-17 12:33:08.711',NULL),(4,2,19,'Sở thích của bé Gia Bảo','Bé rất thích lắp ráp Lego và vẽ tranh siêu nhân.',14,NULL,'2026-12-17 12:33:08.715','2026-12-17 12:33:08.715',NULL);
/*!40000 ALTER TABLE `genealogy_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_owner_histories`
--

LOCK TABLES `genealogy_owner_histories` WRITE;
/*!40000 ALTER TABLE `genealogy_owner_histories` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_owner_histories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_person_merge_histories`
--

LOCK TABLES `genealogy_person_merge_histories` WRITE;
/*!40000 ALTER TABLE `genealogy_person_merge_histories` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_person_merge_histories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_persons`
--

LOCK TABLES `genealogy_persons` WRITE;
/*!40000 ALTER TABLE `genealogy_persons` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_persons` (`id`, `genealogy_id`, `full_name`, `alternate_name`, `gender`, `birth_date`, `death_date`, `birth_place`, `death_place`, `biography`, `avatar_media_id`, `is_living`, `created_by`, `updated_by`, `merged_into_person_id`, `created_at`, `updated_at`, `deleted_at`) VALUES (8,2,'Nguyễn Văn Thành',NULL,'MALE','1955-04-10',NULL,'Nam Định',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.623','2026-12-17 10:07:40.623',NULL),(9,2,'Lê Thị Hoa',NULL,'FEMALE','1958-08-22',NULL,'Nam Định',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.627','2026-12-17 10:07:40.627',NULL),(10,2,'Nguyễn Văn Hùng',NULL,'MALE','1985-11-02',NULL,'Hà Nội',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.629','2026-12-17 10:07:40.629',NULL),(11,2,'Nguyễn Văn Minh',NULL,'MALE','1988-05-12',NULL,'Hà Nội',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.631','2026-12-17 10:07:40.631',NULL),(12,2,'Trần Thị Lan',NULL,'FEMALE','1990-09-20',NULL,'Hải Phòng',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.632','2026-12-17 10:07:40.632',NULL),(13,2,'Nguyễn Minh An',NULL,'MALE','2012-03-15',NULL,'Hà Nội',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.634','2026-12-17 10:07:40.634',NULL),(14,2,'Nguyễn Thảo Vy',NULL,'FEMALE','2015-07-09',NULL,'Đà Nẵng',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 10:07:40.635','2026-12-17 10:07:40.635',NULL),(15,2,'Nguyễn Văn Khang',NULL,'MALE','1930-02-10',NULL,'Nam Định',NULL,NULL,NULL,0,11,NULL,NULL,'2026-12-17 12:33:08.692','2026-12-17 12:33:08.692',NULL),(16,2,'Phạm Thị Lành',NULL,'FEMALE','1933-06-05',NULL,'Nam Định',NULL,NULL,NULL,0,11,NULL,NULL,'2026-12-17 12:33:08.694','2026-12-17 12:33:08.694',NULL),(17,2,'Nguyễn Thị Thu',NULL,'FEMALE','1960-10-15',NULL,'Nam Định',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 12:33:08.695','2026-12-17 12:33:08.695',NULL),(18,2,'Phạm Thị Hoa',NULL,'FEMALE','1987-07-18',NULL,'Đà Nẵng',NULL,NULL,NULL,1,14,NULL,NULL,'2026-12-17 12:33:08.697','2026-12-17 12:33:08.697',NULL),(19,2,'Nguyễn Gia Bảo',NULL,'MALE','2018-09-12',NULL,'Đà Nẵng',NULL,NULL,NULL,1,14,NULL,NULL,'2026-12-17 12:33:08.699','2026-12-17 12:33:08.699',NULL),(20,2,'Hồ sơ nhập nhầm (Thử khôi phục)',NULL,'UNKNOWN','1995-01-01',NULL,'Hà Nội',NULL,NULL,NULL,1,11,NULL,NULL,'2026-12-17 12:33:08.723','2026-12-17 12:33:08.750','2026-12-17 12:33:07.395');
/*!40000 ALTER TABLE `genealogy_persons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_relationships`
--

LOCK TABLES `genealogy_relationships` WRITE;
/*!40000 ALTER TABLE `genealogy_relationships` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_relationships` (`id`, `genealogy_id`, `person_id`, `related_person_id`, `relationship_type`, `parent_type`, `created_by`, `created_at`, `deleted_at`) VALUES (10,2,8,9,'SPOUSE',NULL,11,'2026-12-17 10:07:40.637',NULL),(11,2,11,12,'SPOUSE',NULL,11,'2026-12-17 10:07:40.639',NULL),(12,2,8,10,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.642',NULL),(13,2,9,10,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.644',NULL),(14,2,8,11,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.645',NULL),(15,2,9,11,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.647',NULL),(16,2,11,13,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.648',NULL),(17,2,12,13,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.649',NULL),(18,2,10,14,'PARENT','BIOLOGICAL',11,'2026-12-17 10:07:40.650',NULL),(19,2,15,16,'SPOUSE',NULL,11,'2026-12-17 12:33:08.701',NULL),(20,2,15,17,'PARENT','BIOLOGICAL',11,'2026-12-17 12:33:08.703',NULL),(21,2,16,17,'PARENT','BIOLOGICAL',11,'2026-12-17 12:33:08.704',NULL),(22,2,15,8,'PARENT','BIOLOGICAL',11,'2026-12-17 12:33:08.706',NULL),(23,2,16,8,'PARENT','BIOLOGICAL',11,'2026-12-17 12:33:08.707',NULL),(24,2,10,18,'SPOUSE',NULL,14,'2026-12-17 12:33:08.708',NULL),(25,2,10,19,'PARENT','BIOLOGICAL',14,'2026-12-17 12:33:08.709',NULL),(26,2,18,19,'PARENT','BIOLOGICAL',14,'2026-12-17 12:33:08.710',NULL);
/*!40000 ALTER TABLE `genealogy_relationships` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_representative_change_requests`
--

LOCK TABLES `genealogy_representative_change_requests` WRITE;
/*!40000 ALTER TABLE `genealogy_representative_change_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_representative_change_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_succession_requests`
--

LOCK TABLES `genealogy_succession_requests` WRITE;
/*!40000 ALTER TABLE `genealogy_succession_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_succession_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_trash_items`
--

LOCK TABLES `genealogy_trash_items` WRITE;
/*!40000 ALTER TABLE `genealogy_trash_items` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_trash_items` (`id`, `genealogy_id`, `entity_type`, `entity_id`, `deleted_by`, `delete_reason`, `snapshot_data`, `deleted_at`, `expires_at`, `restored_by`, `restored_at`, `permanently_deleted_at`) VALUES (1,2,'PERSON',20,11,'Dữ liệu mẫu trong thùng rác 30 ngày để kiểm thử khôi phục',NULL,'2026-12-17 12:33:07.395','2027-01-16 12:33:07.395',NULL,NULL,NULL);
/*!40000 ALTER TABLE `genealogy_trash_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_vote_ballots`
--

LOCK TABLES `genealogy_vote_ballots` WRITE;
/*!40000 ALTER TABLE `genealogy_vote_ballots` DISABLE KEYS */;
/*!40000 ALTER TABLE `genealogy_vote_ballots` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_vote_electorates`
--

LOCK TABLES `genealogy_vote_electorates` WRITE;
/*!40000 ALTER TABLE `genealogy_vote_electorates` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_vote_electorates` (`id`, `vote_id`, `genealogy_family_id`, `family_id`, `representative_user_id`, `link_status`, `disconnected_at`, `created_at`) VALUES (1,2,3,5,11,'ACTIVE',NULL,'2026-12-17 10:07:40.656'),(2,2,4,6,14,'ACTIVE',NULL,'2026-12-17 10:07:40.659');
/*!40000 ALTER TABLE `genealogy_vote_electorates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `genealogy_votes`
--

LOCK TABLES `genealogy_votes` WRITE;
/*!40000 ALTER TABLE `genealogy_votes` DISABLE KEYS */;
INSERT  IGNORE INTO `genealogy_votes` (`id`, `genealogy_id`, `vote_type`, `target_branch_id`, `opened_by`, `duration_days`, `starts_at`, `ends_at`, `status`, `closed_early`, `close_reason`, `auto_finalized`, `total_families_snapshot`, `required_participation`, `yes_count`, `no_count`, `result_at`, `created_at`) VALUES (2,2,'DELETE_BRANCH',NULL,11,3,'2026-12-17 10:07:40.471','2026-12-20 10:07:40.471','OPEN',0,NULL,1,2,2,0,0,NULL,'2026-12-17 10:07:40.653');
/*!40000 ALTER TABLE `genealogy_votes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `media_files`
--

LOCK TABLES `media_files` WRITE;
/*!40000 ALTER TABLE `media_files` DISABLE KEYS */;
INSERT  IGNORE INTO `media_files` (`id`, `uploaded_by`, `storage_provider`, `storage_key`, `original_name`, `mime_type`, `file_size`, `media_type`, `created_at`, `deleted_at`) VALUES (1,11,'CLOUDINARY','https://res.cloudinary.com/dslv77lyh/image/upload/v1797502967/hometogether/memories/6/rbnmq8ryp6cnr6ejrpiv.webp','test-family.webp','image/webp',56156,'IMAGE','2026-12-17 10:22:46.384',NULL);
/*!40000 ALTER TABLE `media_files` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `memories`
--

LOCK TABLES `memories` WRITE;
/*!40000 ALTER TABLE `memories` DISABLE KEYS */;
INSERT  IGNORE INTO `memories` (`id`, `created_by`, `family_id`, `genealogy_id`, `album_id`, `title`, `content`, `memory_date`, `visibility`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES (4,11,5,NULL,3,'Đêm giao thừa cả nhà quây quần gói bánh chưng','Năm nay bé An lần đầu tự tay gói được chiếc bánh chưng vuông vắn dưới sự hướng dẫn của ông nội. Cả nhà thức đến giao thừa xem pháo hoa và chúc nhau một năm mới bình an.','2026-10-17','FAMILY','ACTIVE','2026-12-17 10:07:40.604','2026-12-17 10:07:40.604',NULL),(5,12,5,NULL,4,'Bé An đạt giải Nhì học sinh giỏi Toán cấp quận','Cả nhà rất tự hào về sự chăm chỉ của con. Tối nay bố mẹ đưa con đi ăn món nướng con thích nhất!','2026-12-12','FAMILY','ACTIVE','2026-12-17 10:07:40.608','2026-12-17 10:07:40.608',NULL),(6,11,NULL,NULL,NULL,'Nhật ký riêng: Kế hoạch tiết kiệm 5 năm tới','Ghi chú cá nhân về lộ trình tài chính và kế hoạch mua nhà rộng hơn cho gia đình.','2026-12-16','PRIVATE','ACTIVE','2026-12-17 10:07:40.609','2026-12-17 10:07:40.609',NULL),(7,11,5,NULL,5,'Hoàng hôn tuyệt đẹp tại Bãi Sao Phú Quốc','Cả nhà cùng nhau đi dạo trên bờ cát trắng và thưởng thức hải sản nướng ngay sát biển.','2026-08-17','FAMILY','ACTIVE','2026-12-17 12:33:08.677','2026-12-17 12:33:08.677',NULL),(8,12,5,NULL,NULL,'Buổi tối cả nhà tự làm pizza tại bếp','Bé An nhào bột làm mặt cười bằng xúc xích và phô mai. Tuy hơi méo nhưng ngon tuyệt vời!','2026-12-05','FAMILY','ACTIVE','2026-12-17 12:33:08.680','2026-12-17 12:33:08.680',NULL),(9,11,NULL,NULL,NULL,'Ghi chú riêng: Danh sách quà sinh nhật bí mật cho Lan','Gợi ý: đồng hồ dây da nâu hoặc chuyến nghỉ dưỡng cuối tuần ở Ninh Bình.','2026-12-14','PRIVATE','ACTIVE','2026-12-17 12:33:08.683','2026-12-17 12:33:08.683',NULL),(10,11,NULL,2,6,'Lễ giỗ tổ dòng họ Nguyễn năm 2026','Hơn 40 con cháu từ Hà Nội, Nam Định và Đà Nẵng đã tề tựu đông đủ tại nhà thờ họ.','2026-07-17','GENEALOGY','ACTIVE','2026-12-17 12:33:08.686','2026-12-17 12:33:08.686',NULL);
/*!40000 ALTER TABLE `memories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `memory_albums`
--

LOCK TABLES `memory_albums` WRITE;
/*!40000 ALTER TABLE `memory_albums` DISABLE KEYS */;
INSERT  IGNORE INTO `memory_albums` (`id`, `family_id`, `genealogy_id`, `created_by`, `title`, `description`, `cover_media_id`, `visibility`, `status`, `created_at`, `updated_at`, `deleted_at`) VALUES (3,5,NULL,11,'Tết Sum Vầy 2026','Những khoảnh khắc ấm áp bên mâm cơm giao thừa và chúc Tết ông bà.',NULL,'FAMILY','ACTIVE','2026-12-17 10:07:40.601','2026-12-17 10:07:40.601',NULL),(4,5,NULL,12,'Hành trình trưởng thành của An','Lưu lại từng cột mốc đáng nhớ của bé An qua các năm học.',NULL,'FAMILY','ACTIVE','2026-12-17 10:07:40.603','2026-12-17 10:07:40.603',NULL),(5,5,NULL,11,'Chuyến đi biển Phú Quốc','Kỳ nghỉ hè đầy nắng gió của cả gia đình.',NULL,'FAMILY','ACTIVE','2026-12-17 12:33:08.674','2026-12-17 12:33:08.674',NULL),(6,NULL,2,11,'Kỷ niệm dòng họ Nguyễn','Ảnh tư liệu và những buổi họp mặt đại gia đình.',NULL,'GENEALOGY','ACTIVE','2026-12-17 12:33:08.684','2026-12-17 12:33:08.684',NULL);
/*!40000 ALTER TABLE `memory_albums` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `memory_custom_viewers`
--

LOCK TABLES `memory_custom_viewers` WRITE;
/*!40000 ALTER TABLE `memory_custom_viewers` DISABLE KEYS */;
/*!40000 ALTER TABLE `memory_custom_viewers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `memory_media`
--

LOCK TABLES `memory_media` WRITE;
/*!40000 ALTER TABLE `memory_media` DISABLE KEYS */;
INSERT  IGNORE INTO `memory_media` (`id`, `memory_id`, `media_id`, `sort_order`, `created_at`) VALUES (1,6,1,0,'2026-12-17 10:22:46.393');
/*!40000 ALTER TABLE `memory_media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT  IGNORE INTO `notifications` (`id`, `user_id`, `title`, `content`, `type`, `reference_type`, `reference_id`, `is_read`, `read_at`, `created_at`) VALUES (1,11,'Chào mừng đến với HomeTogether','Dữ liệu mẫu cho Gia đình Nguyễn Minh và Gia phả dòng họ Nguyễn đã sẵn sàng để bạn trải nghiệm.','WELCOME','FAMILY',5,1,'2026-12-17 10:24:14.773','2026-12-17 10:07:40.664'),(2,11,'Phiên biểu quyết mới trong gia phả','Gia phả dòng họ Nguyễn đang có 1 phiên biểu quyết cần gia đình bạn bỏ phiếu.','GENEALOGY_VOTE','GENEALOGY',2,0,NULL,'2026-12-17 10:07:40.667'),(3,11,'Cảnh báo ngân sách Quỹ hiếu hỉ','Chi tiêu danh mục Quỹ hiếu hỉ & quà tặng đã vượt hạn mức 3.000.000đ trong tháng.','FINANCE_ALERT','FAMILY',5,0,NULL,'2026-12-17 12:33:08.738'),(4,11,'Công việc sắp đến hạn','Nhắc nhở: Sửa vòi nước rửa bát bị rỉ đến hạn vào ngày mai.','TASK_ASSIGNED','FAMILY',5,0,NULL,'2026-12-17 12:33:08.740'),(5,12,'Chào mừng Trần Thị Lan','Bạn đang tham gia 2 gia đình: Gia đình Nguyễn Minh và Gia đình Ngoại Trần.','WELCOME','FAMILY',8,0,NULL,'2026-12-17 12:33:08.741');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `savings_goals`
--

LOCK TABLES `savings_goals` WRITE;
/*!40000 ALTER TABLE `savings_goals` DISABLE KEYS */;
INSERT  IGNORE INTO `savings_goals` (`id`, `family_id`, `name`, `description`, `target_amount`, `current_amount`, `start_date`, `target_date`, `status`, `created_by`, `created_at`, `updated_at`) VALUES (3,5,'Quỹ du lịch Đà Lạt hè 2027','Chuyến đi nghỉ dưỡng 4 ngày 3 đêm của cả nhà',25000000.00,12500000.00,'2026-12-01','2027-06-17','ACTIVE',11,'2026-12-17 10:07:40.581','2026-12-17 10:07:40.581'),(4,5,'Quỹ dự phòng gia đình','Quỹ dự phòng 6 tháng chi tiêu thiết yếu',100000000.00,45000000.00,'2026-12-01','2027-12-17','ACTIVE',11,'2026-12-17 10:07:40.583','2026-12-17 10:07:40.583'),(5,5,'Quỹ mua đàn Piano cho An','Đàn piano điện tập luyện tại nhà',18000000.00,15300000.00,'2026-08-01','2027-02-17','ACTIVE',12,'2026-12-17 12:33:08.644','2026-12-17 12:33:08.644'),(6,5,'Quỹ bảo trì nhà cửa 2026','Sơn lại phòng khách và thay rèm',15000000.00,15000000.00,'2026-06-01','2026-12-17','ACTIVE',11,'2026-12-17 12:33:08.647','2026-12-17 12:33:08.647');
/*!40000 ALTER TABLE `savings_goals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `transaction_contributors`
--

LOCK TABLES `transaction_contributors` WRITE;
/*!40000 ALTER TABLE `transaction_contributors` DISABLE KEYS */;
/*!40000 ALTER TABLE `transaction_contributors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT  IGNORE INTO `users` (`id`, `email`, `username`, `username_changed_at`, `password_hash`, `full_name`, `avatar_url`, `phone`, `date_of_birth`, `gender`, `status`, `failed_login_attempts`, `locked_until`, `email_verified_at`, `last_login_at`, `created_at`, `updated_at`, `deleted_at`) VALUES (1,'luyen28042006@gmail.com',NULL,NULL,'$2a$12$quIl3rFxdZMwgEam0Bwkre5jIoxWxtwfqdFaP1lLkcBnn7UI5rajS','DANG VAN LUYEN',NULL,NULL,NULL,NULL,'ACTIVE',0,NULL,NULL,NULL,'2026-12-17 06:15:29.799','2026-12-17 06:15:29.799',NULL),(2,'s@k.c',NULL,NULL,'$2a$12$IPoeM3xsnS3xhLUYvzSxq.M3L6eVz39YvKws0vwI2e9EnV04utvse','Dl',NULL,NULL,NULL,NULL,'ACTIVE',0,NULL,NULL,NULL,'2026-12-17 06:26:48.912','2026-12-17 06:26:48.912',NULL),(3,'luyendv@bayern.tokyo',NULL,NULL,'$2a$12$xkLQknMeBycMpCtyAeEOA.9w8S0Bp.uXMQrsARGGXnH6vRC4K0QOC','sss',NULL,NULL,NULL,NULL,'ACTIVE',0,NULL,NULL,NULL,'2026-12-17 06:28:29.829','2026-12-17 06:28:29.829',NULL),(5,'tkclonethunhat@gmail.com',NULL,NULL,NULL,'Văn Luyện Đặng','https://lh3.googleusercontent.com/a/ACg8ocIS2DVY7Go3hheeC4RK0LDsM8K5TG5XcD-aw67dCghnaDV0ew=s96-c',NULL,NULL,NULL,'ACTIVE',0,NULL,'2026-12-17 07:26:37.750','2026-12-17 09:52:18.318','2026-12-17 07:26:37.764','2026-12-17 09:52:18.817',NULL),(6,'gbcsebzg50wc6zg@tempmailapi.io.vn',NULL,NULL,'$2a$12$nKHKuVmRlHQE3UvT3FUhluaNOrT47ck9/3SusefY7jg7vR41caSf2','kkkk',NULL,NULL,NULL,NULL,'ACTIVE',0,NULL,'2026-12-17 09:01:05.215','2026-12-17 09:01:23.885','2026-12-17 09:00:47.478','2026-12-17 09:01:24.292',NULL),(11,'minh.nguyen@hometogether.vn','minhnguye','2026-12-17 11:59:18.134','$2a$12$hMPgdbiAU1ExNOC7Uzbsp.IjchsmVSEpMXuJXt1hk/Kag4YZJRRae','Nguyễn Văn Minh',NULL,NULL,'1988-05-12','MALE','ACTIVE',0,NULL,'2026-12-17 10:07:40.471','2026-12-17 12:33:25.214','2026-12-17 10:07:40.478','2026-12-17 12:33:25.542',NULL),(12,'lan.tran@hometogether.vn','lantran',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Trần Thị Lan',NULL,NULL,'1990-09-20','FEMALE','ACTIVE',0,NULL,'2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.511','2026-12-17 12:33:08.004',NULL),(13,'an.nguyen@hometogether.vn','annguyen',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Nguyễn Minh An',NULL,NULL,'2012-03-15','MALE','ACTIVE',0,NULL,'2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.513','2026-12-17 12:33:08.279',NULL),(14,'hung.nguyen@hometogether.vn','hungnguyen',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Nguyễn Văn Hùng',NULL,NULL,'1985-11-02','MALE','ACTIVE',0,NULL,'2026-12-17 10:07:40.471',NULL,'2026-12-17 10:07:40.516','2026-12-17 12:33:08.537',NULL),(15,'hoa.pham@hometogether.vn','hoapham',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Phạm Thị Hoa',NULL,NULL,'1987-07-18','FEMALE','ACTIVE',0,NULL,'2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.560','2026-12-17 12:33:08.560',NULL),(16,'tuan.le@hometogether.vn','tuanle',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Lê Anh Tuấn',NULL,NULL,'1989-02-14','MALE','ACTIVE',0,NULL,'2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.573','2026-12-17 12:33:08.573',NULL),(17,'mai.tran@hometogether.vn','maitran',NULL,'$2a$12$P4lGXXcORDXTbcOJzZX1cukuRs61f.UQ.MqNraOq/Illn0bqTHY8W','Trần Ngọc Mai',NULL,NULL,'1996-12-01','FEMALE','ACTIVE',0,NULL,'2026-12-17 12:33:07.395',NULL,'2026-12-17 12:33:08.575','2026-12-17 12:33:08.575',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 19:34:45
