import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GlassNavbar } from '../components/GlassNavbar';

interface LegalPageProps {
  type: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const { i18n, t } = useTranslation();
  const isPrivacy = type === 'privacy';
  const isVi = i18n.language?.startsWith('vi');

  const sections = isPrivacy
    ? isVi
      ? [
          {
            title: '1. Thông tin chúng tôi thu thập',
            body: 'HomeTogether chỉ thu thập thông tin cần thiết để vận hành không gian gia đình của bạn, bao gồm: họ tên, địa chỉ email, ngày sinh (tùy chọn để áp dụng quyền phù hợp với lứa tuổi trong gia phả), ảnh đại diện và nội dung do chính bạn tạo (gia đình, thu chi, lịch, công việc, ký ức, cây gia phả). Khi bạn đăng nhập, hệ thống ghi nhận thông tin thiết bị, trình duyệt và địa chỉ IP gần đúng nhằm bảo vệ tài khoản khỏi truy cập trái phép.',
          },
          {
            title: '2. Cách chúng tôi bảo vệ mật khẩu và tài khoản',
            body: 'Mật khẩu của bạn luôn được băm một chiều an toàn (không thể giải ngược) trước khi lưu trữ. Chúng tôi không bao giờ lưu mật khẩu dạng văn bản thuần, không ghi mật khẩu hay mã xác thực OTP vào nhật ký hệ thống, và không lưu mật khẩu Google khi bạn đăng nhập bằng Google.',
          },
          {
            title: '3. Quyền riêng tư tuyệt đối cho dữ liệu gia đình',
            body: 'Mỗi gia đình là một không gian tách biệt. Các ký ức bạn đặt ở chế độ riêng tư chỉ duy nhất bạn có thể xem, kể cả người lập nhóm gia đình cũng không có quyền mở xem hay chỉnh sửa. Lịch sử đăng nhập và danh sách thiết bị là dữ liệu cá nhân chỉ chính chủ tài khoản mới được xem.',
          },
          {
            title: '4. Vị trí và quyền truy cập thiết bị',
            body: 'HomeTogether ưu tiên ước lượng khu vực gần đúng từ địa chỉ IP để cảnh báo đăng nhập bất thường. Chúng tôi không bắt buộc quyền GPS để đăng nhập và không theo dõi vị trí liên tục trong nền.',
          },
          {
            title: '5. Email thông báo và ưu đãi',
            body: 'Chúng tôi luôn gửi các email thiết yếu liên quan đến bảo mật tài khoản (mã OTP xác thực, đặt lại mật khẩu, lời mời gia đình). Email giới thiệu tính năng mới và ưu đãi chỉ được gửi khi bạn chủ động đồng ý và bạn có thể hủy nhận bất kỳ lúc nào.',
          },
          {
            title: '6. Quyền của bạn và liên hệ',
            body: 'Bạn có quyền xem, chỉnh sửa hồ sơ cá nhân, đăng xuất từ xa các thiết bị hoặc yêu cầu xóa tài khoản. Mọi thắc mắc về quyền riêng tư vui lòng liên hệ support@hometogether.vn.',
          },
        ]
      : [
          {
            title: '1. Information We Collect',
            body: 'HomeTogether collects only the information needed to provide your family space, including your full name, email address, optional date of birth (for age-appropriate genealogy permissions), profile photo, and content you choose to add (families, finances, calendars, tasks, memories, and family trees). Basic device, browser, and approximate IP metadata are recorded at sign-in to protect your account.',
          },
          {
            title: '2. Password & Account Security',
            body: 'Passwords are always protected with strong one-way hashing before storage. We never store plaintext passwords, never write passwords or OTP codes into logs, and never store your Google access password when you sign in with Google.',
          },
          {
            title: '3. Strict Family & Personal Privacy',
            body: 'Each family workspace is isolated. Memories marked as Private are visible solely to their creator — even family administrators cannot view or edit them. Active sessions and login history are strictly visible only to the account owner.',
          },
          {
            title: '4. Location & Device Permissions',
            body: 'HomeTogether uses approximate IP-based region estimates for security alerts. GPS permission is never required to sign in and we never track your location continuously in the background.',
          },
          {
            title: '5. Product Updates & Promotional Emails',
            body: 'Essential security emails (OTP verification, password resets, family invitations) are always sent when triggered. Feature announcements and promotional emails are sent only if you explicitly opt in, and you may opt out at any time.',
          },
          {
            title: '6. Your Rights & Contact',
            body: 'You may update your profile, revoke active devices remotely, or request account deletion. For privacy questions, contact support@hometogether.vn.',
          },
        ]
    : isVi
      ? [
          {
            title: '1. Chấp nhận quy định sử dụng',
            body: 'Bằng việc tạo tài khoản và sử dụng HomeTogether, bạn đồng ý tuân thủ Quy định sử dụng dịch vụ này và Chính sách bảo mật của chúng tôi. Nếu bạn chưa đủ 18 tuổi, vui lòng sử dụng dưới sự đồng ý và hướng dẫn của cha mẹ hoặc người giám hộ.',
          },
          {
            title: '2. Trách nhiệm bảo mật tài khoản',
            body: 'Mỗi người dùng sử dụng một tài khoản riêng với thông tin trung thực. Bạn có trách nhiệm giữ bí mật mật khẩu, mã OTP và thiết bị đăng nhập của mình. Vui lòng thông báo ngay cho chúng tôi nếu phát hiện truy cập trái phép.',
          },
          {
            title: '3. Quyền sở hữu nội dung gia đình',
            body: 'Toàn bộ ảnh, câu chuyện, ghi chép tài chính và thông tin gia phả bạn tải lên đều thuộc quyền sở hữu của bạn và gia đình bạn. Việc liên kết một gia đình vào cây gia phả chung không chuyển quyền sở hữu dữ liệu riêng tư của gia đình đó cho người khác.',
          },
          {
            title: '4. Nguyên tắc đồng thuận trong cây gia phả',
            body: 'Khi nhiều gia đình cùng tham gia một cây gia phả chung, mỗi gia đình có một đại diện và một tiếng nói bình đẳng. Các thay đổi lớn ảnh hưởng đến nhiều nhánh phải tuân theo cơ chế biểu quyết minh bạch của nền tảng.',
          },
          {
            title: '5. Hành vi bị nghiêm cấm',
            body: 'Không sử dụng HomeTogether để phát tán nội dung vi phạm pháp luật, xâm phạm quyền riêng tư của người khác, giả mạo danh tính hoặc can thiệp trái phép vào hệ thống bảo mật của dịch vụ.',
          },
          {
            title: '6. Thay đổi dịch vụ và điều khoản',
            body: 'HomeTogether có thể cập nhật các tính năng mới hoặc điều chỉnh quy định khi cần thiết (bao gồm các gói dịch vụ mở rộng trong tương lai). Mọi thay đổi quan trọng sẽ được thông báo rõ ràng trước khi áp dụng.',
          },
        ]
      : [
          {
            title: '1. Acceptance of Terms',
            body: 'By creating an account and using HomeTogether, you agree to these Terms of Service and our Privacy Policy. If you are under 18, please use the platform with guidance and consent from a parent or guardian.',
          },
          {
            title: '2. Account Responsibility',
            body: 'Each user maintains an individual account with accurate information. You are responsible for keeping your password, OTP codes, and signed-in devices secure, and notifying us promptly of any unauthorized access.',
          },
          {
            title: '3. Ownership of Your Content',
            body: 'All photos, stories, financial records, and genealogy entries you upload remain yours and your family’s. Linking a family to a shared family tree never transfers ownership of that family’s private data.',
          },
          {
            title: '4. Consensual Genealogy Governance',
            body: 'When multiple families collaborate on a shared family tree, each family has one representative and one equal voice. Major actions affecting shared branches follow the platform’s transparent voting rules.',
          },
          {
            title: '5. Prohibited Conduct',
            body: 'You may not use HomeTogether to distribute unlawful content, violate others’ privacy, impersonate another person, or attempt to bypass security controls.',
          },
          {
            title: '6. Updates to Services & Terms',
            body: 'HomeTogether may introduce new features or update these terms as the platform grows, including future optional paid plans. Significant changes will be communicated clearly in advance.',
          },
        ];

  return (
    <div className="app-glass-canvas min-h-screen text-slate-900 dark:text-slate-100">
      <GlassNavbar />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t('auth.goRegister')}</span>
          </Link>
          <Link
            to={isPrivacy ? '/terms' : '/privacy'}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {isPrivacy ? t('auth.termsOfService') : t('auth.privacyPolicy')} →
          </Link>
        </div>

        <article className="app-glass-card mt-6 rounded-3xl p-7 sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-300">
            {isPrivacy ? <ShieldCheck className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
            <span>{t('brand.name')}</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {isPrivacy ? t('auth.privacyPolicy') : t('auth.termsOfService')}
          </h1>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {isVi ? 'Cập nhật lần cuối: 17/12/2026' : 'Last updated: December 17, 2026'}
          </p>

          <div className="mt-8 space-y-7 border-t border-slate-200/80 pt-8 dark:border-white/10">
            {sections.map((sec) => (
              <section key={sec.title}>
                <h2 className="text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                  {sec.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
};
