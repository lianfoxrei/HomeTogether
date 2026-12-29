import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GlassNavbar } from '../components/GlassNavbar';

interface LegalPageProps {
  type: 'privacy' | 'terms';
}

type LangKey = 'vi' | 'en' | 'ja' | 'zh';

const PRIVACY_SECTIONS: Record<LangKey, Array<{ title: string; body: string }>> = {
  vi: [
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
  ],
  en: [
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
  ],
  ja: [
    {
      title: '1. 収集する情報',
      body: 'HomeTogetherは、家族スペースの運営に必要な情報のみを収集します（氏名、メールアドレス、任意で生年月日、プロフィール写真、および家族・家計・カレンダー・タスク・思い出・家系図などの作成データ）。アカウント保護のため、ログイン時にデバイス・ブラウザ・おおよそのIP情報を記録します。',
    },
    {
      title: '2. パスワードとアカウント保護',
      body: 'パスワードは保存前に安全な一方向ハッシュで保護されます。平文パスワードの保存やログへのパスワード・OTPの記録は一切行わず、Googleログイン時もGoogleパスワードを保存しません。',
    },
    {
      title: '3. 家族・個人データの厳格なプライバシー',
      body: '各家族ワークスペースは完全に分離されています。非公開の思い出は作成者本人のみが閲覧でき、家族管理者であっても閲覧・編集できません。ログイン履歴と端末一覧は本人のみに表示されます。',
    },
    {
      title: '4. 位置情報とデバイス権限',
      body: '不審なログインを検知するため、IPアドレスからおおよその地域を推定します。ログイン時にGPS権限を強制したり、バックグラウンドで継続的に位置を追跡したりすることはありません。',
    },
    {
      title: '5. 通知メールとお知らせ',
      body: 'アカウント保護に必要なメール（OTP認証、パスワード再設定、家族招待）は随時送信されます。新機能やキャンペーンのお知らせは同意された場合のみ送信され、いつでも解除できます。',
    },
    {
      title: '6. お客様の権利とお問い合わせ',
      body: 'プロフィールの編集、端末の遠隔ログアウト、アカウント削除のリクエストが可能です。プライバシーに関するお問い合わせは support@hometogether.vn までご連絡ください。',
    },
  ],
  zh: [
    {
      title: '1. 我们收集的信息',
      body: 'HomeTogether 仅收集运行家庭空间所需的必要信息，包括姓名、电子邮箱、可选的出生日期（用于家谱年龄权限）、头像以及您主动创建的内容（家庭、账务、日程、任务、回忆与家谱）。登录时会记录基本设备、浏览器和近似 IP 信息以保护账号安全。',
    },
    {
      title: '2. 密码与账号安全',
      body: '您的密码在存储前均经过高强度单向哈希保护。我们绝不存储明文密码，绝不将密码或 OTP 验证码写入日志，也不会在使用 Google 登录时保存您的 Google 密码。',
    },
    {
      title: '3. 严格的家庭与个人隐私隔离',
      body: '每个家庭空间均独立隔离。设为私密的回忆仅创建者本人可见，即便是家庭管理员也无权查看或编辑。登录历史和设备列表仅账号本人可见。',
    },
    {
      title: '4. 位置与设备权限',
      body: 'HomeTogether 通过近似 IP 地区用于异常登录提醒，登录不强制要求 GPS 权限，也不会在后台持续追踪您的位置。',
    },
    {
      title: '5. 通知与推广邮件',
      body: '账号安全相关邮件（OTP 验证、重置密码、家庭邀请）会在触发时发送。新功能介绍与优惠邮件仅在您明确同意后发送，且随时可退订。',
    },
    {
      title: '6. 您的权利与联系方式',
      body: '您可以随时修改个人资料、远程退出其他设备或申请删除账号。如有隐私疑问，请联系 support@hometogether.vn。',
    },
  ],
};

const TERMS_SECTIONS: Record<LangKey, Array<{ title: string; body: string }>> = {
  vi: [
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
  ],
  en: [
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
  ],
  ja: [
    {
      title: '1. 利用規約への同意',
      body: 'HomeTogetherのアカウントを作成・利用することにより、本利用規約およびプライバシーポリシーに同意したものとみなされます。18歳未満の方は保護者の同意と指導のもとでご利用ください。',
    },
    {
      title: '2. アカウント管理の責任',
      body: '各ユーザーは正確な情報で個別のアカウントを維持してください。パスワード、OTPコード、ログイン端末を安全に管理し、不正アクセスを発見した場合は速やかにご連絡ください。',
    },
    {
      title: '3. コンテンツの所有権',
      body: 'アップロードされた写真、思い出、家計記録、家系図データの所有権はすべてご本人およびご家族に帰属します。家族を共有家系図に連携しても、家族のプライベートデータの所有権は移転しません。',
    },
    {
      title: '4. 家系図における合意形成の原則',
      body: '複数の家族が共有家系図に参加する場合、各家族は1名の代表者と平等な1票を持ちます。重要な変更は透明な投票ルールに従って決定されます。',
    },
    {
      title: '5. 禁止事項',
      body: '違法コンテンツの配布、他者のプライバシー侵害、なりすまし、またはセキュリティ機構への不正干渉にHomeTogetherを使用してはなりません。',
    },
    {
      title: '6. サービスおよび規約の変更',
      body: 'HomeTogetherは新機能の追加や規約の改定を行う場合があります。重要な変更については事前に分かりやすくお知らせします。',
    },
  ],
  zh: [
    {
      title: '1. 接受服务条款',
      body: '创建并使用 HomeTogether 账号即表示您同意遵守本服务条款与隐私政策。若您未满 18 周岁，请在父母或监护人的同意与指导下使用。',
    },
    {
      title: '2. 账号安全责任',
      body: '每位用户应使用真实信息维护独立账号，并妥善保管密码、OTP 验证码及已登录设备。如发现异常访问，请及时通知我们。',
    },
    {
      title: '3. 家庭内容所有权',
      body: '您上传的所有照片、回忆、账务记录与家谱资料均归您及您的家庭所有。将家庭关联至共享家谱不会转移该家庭私密数据的所有权。',
    },
    {
      title: '4. 家谱共治与投票原则',
      body: '多个家庭共同参与同一家谱时，每个家庭拥有一名代表与平等的一票。涉及重大变更的操作须遵循平台透明的投票机制。',
    },
    {
      title: '5. 禁止行为',
      body: '禁止利用 HomeTogether 传播违法内容、侵犯他人隐私、冒充他人身份或试图绕过系统安全机制。',
    },
    {
      title: '6. 服务与条款更新',
      body: 'HomeTogether 可能随产品发展新增功能或调整条款。任何重要变更均会在生效前提前清晰通知。',
    },
  ],
};

const LAST_UPDATED: Record<LangKey, string> = {
  vi: 'Cập nhật lần cuối: 17/12/2026',
  en: 'Last updated: December 17, 2026',
  ja: '最終更新日：2026年12月17日',
  zh: '最后更新：2026年12月17日',
};

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const { i18n, t } = useTranslation();
  const isPrivacy = type === 'privacy';
  const rawLang = (i18n.language || 'vi').toLowerCase();
  const lang: LangKey = rawLang.startsWith('vi')
    ? 'vi'
    : rawLang.startsWith('ja')
      ? 'ja'
      : rawLang.startsWith('zh')
        ? 'zh'
        : 'en';

  const sections = isPrivacy ? PRIVACY_SECTIONS[lang] : TERMS_SECTIONS[lang];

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
            {LAST_UPDATED[lang]}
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
