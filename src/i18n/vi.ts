import type { TranslationDictionary } from './en';

export const vi: TranslationDictionary = {
  'common.back': 'Quay lại',
  'common.home': 'Trang chủ',
  'common.cancel': 'Huỷ',
  'common.reset': 'Đặt lại',
  'common.closeDialog': 'Đóng hộp thoại',
  'common.locked': 'Đã khoá',
  'common.allLevels': 'Tất cả màn',
  'common.hint': 'Gợi ý',

  'splash.tagline': 'Dọn gọn · Xếp khớp · Thư giãn',
  'splash.loading': 'SNAPPIO đang tải',

  'home.settings': 'Cài đặt',
  'home.progressTitle': 'Tiến độ dọn dẹp của bạn',
  'home.allComplete': 'Đã xong hết các màn — chơi lại để lấy 3 sao nhé!',
  'home.upNext': 'Tiếp theo · {theme}: {level}',
  'home.playAgain': 'Chơi lại',
  'home.playLevel': 'Chơi · Màn {id}',
  'home.albumButton': 'Bộ sưu tập · {stamps}/{total} con dấu',
  'home.footer':
    '{levels} câu đố ấm áp · {themes} căn phòng theo chủ đề · chơi offline',

  'levels.title': 'Các màn',
  'levels.completedCount': 'Đã xong {completed}/{total} màn',
  'levels.levelStars': 'Màn {id}, {name}, {stars} sao',
  'levels.levelLocked': 'Màn {id}, đã khoá',
  'levels.locked': 'Đã khoá',
  'levels.starsA11y': '{stars}/{max} sao',

  'album.title': 'Bộ sưu tập dọn dẹp',
  'album.stampsSummary': 'Đã có {stamps}/{total} con dấu căn phòng',
  'album.hintEmptyTitle': 'Bộ sưu tập con dấu đang chờ bạn',
  'album.hintEmptyBody':
    'Hoàn thành cả 3 màn trong một căn phòng để nhận con dấu. Bắt đầu với Bàn Học nhé!',
  'album.hintNextTitle': 'Con dấu tiếp theo · {name}',
  'album.hintNextBodyOne':
    'Dọn thêm {count} màn trong căn phòng này để lấp đầy trang.',
  'album.hintNextBodyMany':
    'Dọn thêm {count} màn trong căn phòng này để lấp đầy trang.',
  'album.hintDoneTitle': 'Căn phòng nào cũng có dấu!',
  'album.hintDoneBody':
    'Cả ngôi nhà đã gọn gàng. Chơi lại căn phòng bất kỳ để lấy 3 sao và ngắm bộ sưu tập nhé.',
  'album.next': 'TIẾP',
  'album.statusStamped': 'Đã đóng dấu',
  'album.statusLocked': 'Đã khoá',
  'album.statusInProgress': 'Đang dở',
  'album.statusReady': 'Sẵn sàng dọn',
  'album.cardA11y':
    '{name}, {status}, {completed}/{total} màn, {stars}/{maxStars} sao',
  'album.stampEarned': ', đã nhận con dấu',
  'album.meta': '{status} · {completed}/{total} màn · ★ {stars}/{maxStars}',

  'settings.title': 'Cài đặt',
  'settings.playSection': 'Chơi',
  'settings.relaxedTitle': 'Chế độ thư giãn',
  'settings.relaxedSubtitle': 'Không đồng hồ đếm ngược — dọn theo nhịp của bạn',
  'settings.relaxedA11y': 'Chế độ thư giãn, không đếm ngược',
  'settings.soundSection': 'Âm thanh & cảm giác',
  'settings.musicTitle': 'Nhạc nền',
  'settings.musicSubtitle': 'Giai điệu nhẹ nhàng lặp lại',
  'settings.musicEnabledA11y': 'Bật nhạc nền',
  'settings.musicVolume': 'Âm lượng nhạc',
  'settings.sfxTitle': 'Hiệu ứng âm thanh',
  'settings.sfxSubtitle': 'Tiếng bụp, khớp và ngân vang',
  'settings.sfxEnabledA11y': 'Bật hiệu ứng âm thanh',
  'settings.sfxVolume': 'Âm lượng hiệu ứng',
  'settings.sfxVolumeA11y': 'Âm lượng hiệu ứng âm thanh',
  'settings.hapticsTitle': 'Rung phản hồi',
  'settings.hapticsSubtitle': 'Rung nhẹ khi chọn và xếp khớp',
  'settings.hapticsEnabledA11y': 'Bật rung phản hồi',
  'settings.languageTitle': 'Ngôn ngữ',
  'settings.languageSubtitle': 'Chữ trong ứng dụng và trò chơi',
  'settings.languageSystem': 'Theo hệ thống',
  'settings.languageEnglish': 'English',
  'settings.languageVietnamese': 'Tiếng Việt',
  'settings.languageA11y': 'Ngôn ngữ',
  'settings.progressSection': 'Tiến độ',
  'settings.savedProgressTitle': 'Tiến độ đã lưu',
  'settings.savedProgressSummary':
    'Đã xong {completed}/{total} màn · {stars}/{maxStars} sao',
  'settings.resetProgress': 'Xoá tiến độ',
  'settings.aboutSection': 'Giới thiệu',
  'settings.version': 'SNAPPIO · Phiên bản {version}',
  'settings.aboutBody':
    '{levels} câu đố dọn dẹp ấm áp trong {themes} căn phòng theo chủ đề. Chơi offline. Không quảng cáo, không tài khoản, không theo dõi.',
  'settings.privacyPolicy': 'Chính sách bảo mật',
  'settings.resetModalTitle': 'Xoá toàn bộ tiến độ?',
  'settings.resetModalBody':
    'Thao tác này xoá mọi sao và điểm cao nhất, khoá lại các màn 2–{totalLevels}, và xoá chuỗi Dọn mỗi ngày. Cài đặt âm thanh và rung vẫn được giữ nguyên.',

  'settings.backupSection': 'Sao lưu',
  'settings.backupTitle': 'Sao lưu tiến độ',
  'settings.backupSubtitle':
    'Xuất bản chụp để lưu/chia sẻ, hoặc dán vào để khôi phục tiến độ và cài đặt.',
  'settings.backupExport': 'Xuất tiến độ',
  'settings.backupImport': 'Nhập tiến độ',
  'settings.backupShareTitle': 'Sao lưu tiến độ SNAPPIO',
  'settings.backupExportFailed': 'Không mở được bảng chia sẻ. Thử lại nhé.',
  'settings.backupImportTitle': 'Nhập tiến độ',
  'settings.backupImportHint':
    'Dán JSON sao lưu SNAPPIO từ máy khác hoặc ghi chú.',
  'settings.backupPlaceholder': 'Dán JSON sao lưu vào đây',
  'settings.backupCheck': 'Kiểm tra bản sao lưu',
  'settings.backupImportConfirmTitle': 'Thay tiến độ hiện tại?',
  'settings.backupImportSummary':
    '{completed}/{total} màn · {stars}/{maxStars} sao · kèm cài đặt · xuất ngày {date}',
  'settings.backupImportConfirm': 'Nhập',
  'settings.backupImportDoneTitle': 'Đã nhập bản sao lưu',
  'settings.backupImportDoneBody': 'Tiến độ và cài đặt đã được khôi phục.',
  'settings.backupDone': 'Xong',
  'settings.backupErrorInvalidJson': 'Nội dung không phải JSON hợp lệ.',
  'settings.backupErrorInvalidFormat': 'Đây không phải bản sao lưu SNAPPIO.',
  'settings.backupErrorUnsupportedVersion':
    'Phiên bản sao lưu này chưa được hỗ trợ.',
  'settings.backupErrorInvalidProgress':
    'Dữ liệu tiến độ trong bản sao lưu bị lỗi hoặc thiếu.',
  'settings.backupErrorInvalidSettings':
    'Dữ liệu cài đặt trong bản sao lưu bị lỗi hoặc thiếu.',

  'daily.title': 'Dọn mỗi ngày',
  'daily.subtitle': 'Khay mới mỗi ngày · {theme}',
  'daily.doneSubtitle': 'Hôm nay đã xong · {theme}',
  'daily.play': 'Chơi hôm nay',
  'daily.replay': 'Chơi lại hôm nay',
  'daily.streak': 'Chuỗi {count} ngày',
  'daily.streakBest': 'Kỷ lục: {count}',
  'daily.completeTitle': 'Hoàn thành thử thách hôm nay',
  'daily.completeSubtitle': '{theme} · khay hôm nay',
  'daily.completeBody': 'Mai quay lại nhận khay mới nhé!',

  'endless.title': 'Zen Endless',
  'endless.subtitle': 'Không đồng hồ · mỗi lượt một khay mới, 5–8 món',
  'endless.play': 'Bắt đầu lượt thư giãn',
  'endless.trayTitle': 'Zen Endless · Mâm {tray}',
  'endless.completeTitle': 'Hoàn thành mâm {tray}',
  'endless.completeSubtitle':
    '{theme} · Lượt chơi: {cleared} mâm · {score} điểm',
  'endless.nextTray': 'Mâm tiếp theo',

  'game.levelLockedTitle': 'Màn đang khoá',
  'game.levelLockedBody': 'Hoàn thành các màn trước để mở khoá Màn {id}.',
  'game.backToLevels': 'Về danh sách màn',
  'game.levelNotFoundTitle': 'Không tìm thấy màn',
  'game.levelNotFoundBody': 'Màn này chưa tồn tại.',
  'game.pauseA11y': 'Tạm dừng trò chơi',
  'game.levelTitle': 'Màn {id}',
  'game.remaining': 'Còn {count} món',
  'game.orderTip': 'Xếp đúng thứ tự 1 → {count}',
  'game.dragTip': 'Kéo từng món vào ô bóng tương ứng',
  'game.hintOrder': 'Tiếp theo: {item} vào ô số {n}',
  'game.hintLook': 'Tìm ô bóng đang sáng cho {item}',
  'game.hintButton': 'Gợi ý',
  'game.hintButtonA11y': 'Hiện một gợi ý',
  'game.levelCompleteTitle': 'Hoàn thành màn {id}',
  'game.completionSubtitle': '{theme} · {level}',
  'game.perfect': 'TUYỆT VỜI!',
  'game.niceWork': 'LÀM TỐT LẮM!',
  'game.score': 'ĐIỂM',
  'game.moves': 'Lượt kéo',
  'game.time': 'Thời gian',
  'game.hints': 'Gợi ý',
  'game.nextLevel': 'Màn tiếp theo',
  'game.finishedAll':
    'Bạn đã chinh phục mọi màn của SNAPPIO! Chơi lại bất kỳ màn nào để lấy thêm sao.',
  'game.replay': 'Chơi lại',
  'game.pauseTitle': 'Đã tạm dừng',
  'game.organized': 'Đã xếp xong',
  'game.resume': 'Tiếp tục',
  'game.restart': 'Chơi lại',
  'game.timeUpTitle': 'Hết giờ!',
  'game.levelSubtitle': 'Màn {id} · {title}',
  'game.timeUpBody':
    'Bạn đã xếp được {placed}/{total} món. Thử lại lần nữa nhé!',
  'game.tryAgain': 'Thử lại',
  'game.relaxedNudgeTitle': 'Thích chơi không đồng hồ?',
  'game.relaxedNudgeBody':
    'Chế độ thư giãn sẽ tắt đếm ngược. Sao, gợi ý và lỗi vẫn tính như cũ.',
  'game.relaxedNudgeAction': 'Thử chế độ thư giãn',

  'tutorial.drag': 'Kéo từng món vào ô bóng tương ứng',
  'tutorial.hint': 'Bí quá? Nhấn Gợi ý để xem manh mối',
  'tutorial.skip': 'Bỏ qua',
  'tutorial.skipA11y': 'Bỏ qua hướng dẫn',

  'privacy.title': 'Chính sách bảo mật',
  'privacy.effective': 'Ngày hiệu lực: 15 tháng 12 năm 2026',
  'privacy.s1t': 'Chúng tôi thu thập gì',
  'privacy.s1p1':
    'Không gì cả. SNAPPIO không có tài khoản, không phân tích, không SDK quảng cáo, không dịch vụ báo lỗi và không máy chủ. Trò chơi không truyền dữ liệu cá nhân.',
  'privacy.s2t': 'Những gì được lưu trên thiết bị của bạn',
  'privacy.s2p1':
    'SNAPPIO lưu tiến độ các màn, số sao, điểm cao nhất, số lượt kéo tốt nhất và thời gian chơi, cùng cài đặt âm thanh (bật/tắt nhạc, hiệu ứng và âm lượng) và tuỳ chọn rung ngay trên thiết bị bằng bộ nhớ ứng dụng Android.',
  'privacy.s2p2':
    'SNAPPIO không truyền thông tin này ra khỏi thiết bị. Ứng dụng khác không đọc được. Tiến độ sẽ bị xoá khi bạn gỡ SNAPPIO hoặc dùng Cài đặt → Xoá tiến độ; cài đặt âm thanh và rung bị xoá khi gỡ ứng dụng.',
  'privacy.s3t': 'Quyền truy cập',
  'privacy.s3p1':
    'SNAPPIO không yêu cầu quyền chạy. Manifest khai báo các quyền thông thường do thành phần Android/Expo dùng: VIBRATE (rung phản hồi tuỳ chọn), MODIFY_AUDIO_SETTINGS (âm thanh trò chơi), WAKE_LOCK (phát âm thanh đi kèm), và INTERNET / ACCESS_NETWORK_STATE (do React Native/Expo thêm vào nhưng không dùng khi chơi).',
  'privacy.s3p2':
    'Không dùng camera, micro, vị trí, danh bạ, bộ nhớ hay mã nhận dạng quảng cáo. Ứng dụng không đọc tệp ngoài vùng lưu trữ riêng của nó.',
  'privacy.s4t': 'Trẻ em và bên thứ ba',
  'privacy.s4p1':
    'Trò chơi không có nội dung do người dùng tạo, không chat, không liên kết ngoài và không thu thập dữ liệu bởi bên thứ ba. Phù hợp với mọi lứa tuổi.',
  'privacy.s5t': 'Thay đổi',
  'privacy.s5p1':
    'Nếu chính sách thay đổi, nội dung cập nhật sẽ đi kèm phiên bản ứng dụng mới và ghi rõ ngày hiệu lực mới.',
  'privacy.s6t': 'Liên hệ',
  'privacy.s6p1':
    'Nếu có câu hỏi về quyền riêng tư, vui lòng liên hệ nhà phát triển tại doanquochieu2104@gmail.com.',
};
