(() => {
'use strict'
const key='gs.v6b.lang'
let lang
try{lang=localStorage.getItem(key)}catch{}
let en=lang==='en'
const messages=new Map()
for(const row of `
Cài game|Install game
Đang tải giao diện…|Loading interface…
Đang chuẩn bị sân đấu…|Preparing the arena…
Cài đặt mở đầu|Opening settings
Tắt âm thanh mở đầu|Mute intro
Đóng cài đặt|Close settings
Phim có chữ tiếng Việt và nhạc nền. Có thể bấm Bỏ qua hoặc phím Esc sau vài giây đầu.|After a few seconds, click Skip or press Esc to skip the opening film.
Khởi đầu mới|New game
Khởi đầu mới ›|New game ›
Tiếp tục phủ ›|Continue ›
Sẵn sàng khởi hành|Ready
Võ phủ Bát Quốc|Houses of the Eight Kingdoms
Xem dẫn truyện|Watch intro
Chơi online|Play online
Bỏ qua|Skip
Âm: Tắt|Sound off
Âm: Bật|Sound on
Mở bản lưu để phục hồi|Recover save
Về màn bắt đầu|Back to title
Đang mở menu…|Opening menu…
Đấu trường|Arena
Tài khoản|Account
Thoát game|Quit
Màn hình|Display
Toàn màn hình|Fullscreen
Cửa sổ|Windowed
Cỡ cửa sổ|Window size
Trận thử · 5 đấu 5|Practice · 5v5
Xem khung chân dung, thanh nộ và dấu hiệu tung chiêu của hai đội. Tiến độ trận thử được giữ riêng đến khi tải lại trang.|Check portraits, rage and cast indicators for both teams. This practice match resets when you reload.
Ngôn ngữ|Language
Chiêu · Gọn|Reduced FX
Chỉ áp dụng trong phiên này.|Only available this session.
Bật âm thanh và tăng âm lượng tổng, nhạc nền để nghe thử.|Unmute and raise master and music volume to preview.
Tuyến sau|Back row
Tuyến giữa|Middle row
Tuyến trước　→|Front row →
Chưa có dự bị|No reserves
Đang ra sân|In play
Hồ sơ đấu sĩ|Fighter profile
Truy Kích|Pursuit
Truy Hồn Tiễn|Soulseeker
Vạn Tiễn Tề Phát|Arrow Storm
Tuyệt chiêu|Ultimate
Bình thường|Normal
Tâm lý|Morale
Vững|Steady
Tốc|Speed
Hành vi|Behavior
Theo đội|Follow team
Tầm xa|Ranged
Cận chiến|Melee
Chuyển ô|Move
Hủy nháp|Discard
Cân bằng|Balanced
Phục Thù|Vengeance
Da Dày|Thick Skin
Nhà kho|Warehouse
Trả về mặc định|Restore defaults
Chiêu · Giảm|Light VFX
Giải vòng tròn|Round robin
Ngang sức|Evenly matched
Đổi vị trí đấu sĩ|Reposition a fighter
Đánh nhanh|Quick battle
Chọn một ô rồi bấm phím mới.|Select a slot, then press a new key.
Phím trong trận (cố định)|Battle shortcuts (fixed)
Tuyệt chiêu (Thủ công)|Ultimate (manual)
Tự động / Thủ công|Auto / Manual
Đổi tốc độ ×1 / ×2|Switch speed ×1 / ×2
Tạm dừng / Tiếp tục|Pause / Resume
Đóng tạm dừng / Rời ván|Close pause menu / Leave round
Đã trả mọi phím về mặc định.|Default shortcuts restored.
Ván đang đấu|In progress
Bấm Tiếp tục để vào lại ván.|Select Continue to resume the round.
Cho máy yếu: bớt hiệu ứng và độ nét để trận nhẹ hơn|Reduce effects and resolution for better performance
Sương, mặt nước và bóng cây chuyển động|Animate mist, water and shadows
Giảm: bớt hạt và chớp sáng, vẫn đủ báo vùng và đòn trúng|Reduce particles and flashes while keeping area and hit indicators
Bạn đã tuyển tân binh. Chợ thường mở sau trận giải đầu tiên.|Rookie recruited. The regular market opens after your first league match.
Lôi Đài / Chợ Gò|Ring / Hill Market
Cúp Quốc gia|National Cup
Tuần này|This week
Trong nước|Domestic
Lôi Đài|Ring
Võ phủ|House
Trận|Played
Điểm|Points
Cá nhân|Individual
Luật hạng|Ranking rules
Vòng tròn · Đánh đủ 2 ván|Round robin · Play both rounds
Sở trường · Hỏa lực hỗn hợp|Specialty · Mixed firepower
Có thể đổi người giữa hai ván|Substitutions allowed between rounds
Cơ sở trong phủ|House facilities
Doanh Trại|Barracks
Lò Đào Tạo|Academy
Kho Phủ|Storehouse
Võ Đường|Training Hall
Y Quán|Infirmary
Tìm người|Find fighters
Tìm trong giải|Search league
Danh dự|Honor
Nhu cầu|Needs
Tình báo|Intel
Tổng lực đối thủ|Opponent power
Chưa rõ danh tính và binh chủng. Cần Thám Báo cấp 4.|Names and classes hidden. Requires Scouting Lv. 4.
Thành tích giải trong nước|Domestic record
Xếp hạng|Rank
Thắng · Hòa · Thua|Wins · Draws · Losses
Ván thắng · Ván thua|Rounds won · lost
Ước lượng tiềm năng|Potential estimate
Thiên phú ứng viên|Candidate talents
Đội hình đối thủ|Opponent lineup
Chưa giao việc|Idle
Song Kiếm · hậu duệ nữ tướng Bùi Thị Xuân|Twin Blades · Descendant of General Bùi Thị Xuân
Bảo Kiếm Phá Giáp −3 giáp mỗi nhát thường. Tối đa 12 tầng trong 4 giây. Cả đội hưởng.|Armor Breaker reduces enemy armor by 3 per basic hit for the whole team. Stacks up to 12 times for 4s.
Kiếm Tâm +3,6% tốc đánh, xuyên 3,6 giáp. Mỗi nhát thường thêm một tầng. Tối đa 5 tầng, giữ 4 giây.|Sword Heart grants 3.6% attack speed and 3.6 armor penetration per basic hit. Stacks up to 5 times for 4s.
Bối cảnh|Background
Cô mặc áo con trai đến trường làng, học chữ để đọc bài vị nhà mình. Đêm lên Núi Tản tập kiếm, chân buộc túi cát.|Dressed as a boy, she attended the village school to read her ancestors’ tablets. At night she practiced swordplay on Mount Tản with sandbags tied to her legs.
Trên đường Vân Du, cô chắn hổ giữa đèo, khiến đàn voi quỳ, mở kho thóc năm đói và giành dùi trống trên lũy.|On her travels she faced a tiger in a mountain pass, made elephants kneel, opened the granary during a famine and seized the drumstick on the ramparts.
Voi Không Lùi|Elephants Stand Firm
Bảo vật|Relic
Khăn Đỏ|Red Scarf
Truyện|Story
7 hồi · mời về phủ|7 chapters · Invite to your House
Vân Du mở khóa ở Giải Huyện|Travel unlocks in the District League
Xếp đội|Formation
Aura đội ra sân|Lineup aura
Hình trận|Graphics
Hình nhẹ · Tắt|Lite · Off
Hình nhẹ · Bật|Lite · On
Cảnh nền · Bật|Scene · On
Cảnh nền · Tắt|Scene · Off
Chiêu · Đủ|Full VFX
Giao diện quản lý|Management theme
Mặc định|Default
Quân lệnh Đông Sơn|Đông Sơn Orders
Ngọc Lam · Cố Đô|Jade · Old Capital
Hiển thị|Display
Hoạt ảnh Phủ · Bật|House motion · On
Hoạt ảnh Phủ · Tắt|House motion · Off
Đổi phím tắt|Edit shortcuts
Bản lưu|Save data
Lần lưu|Save number
Tự lưu trên máy sau mỗi giao dịch và từng ván.|Saved locally after each transaction and round.
Xuất bản lưu|Export save
Nhập bản lưu|Import save
Lập phủ mới|New House
Quay lại cài đặt|Back to settings
Điều hướng|Navigation
Tiến trình tải tài nguyên|Loading progress
Làng|Village
Thám báo|Scouting
Vân Du|Travel
Chợ · Chiêu mộ|Market · Recruit
Chính điện · Ngân khố|Main Hall · Treasury
Sân tập · Xếp đội|Training yard · Lineup
Chính ngọ · Đổi thời điểm|Noon · Change time
Kết quả · Giải vòng tròn|Results · Round robin
Hòa · Xem thống kê|Draw · View stats
Nhà kho, phím I|Warehouse, shortcut I
Sang tuần|Next week
Nâng một công trình|Upgrade a building
Tự động|Auto
Thủ công|Manual
Máu đội ta|Team HP
Nộ|Rage
Thanh xanh ngắn lại khi đội mất máu.|The green bar shrinks as your team loses HP.
Đấu sĩ vừa tung tuyệt kỹ và tiêu hao Nộ.|Your fighter spent rage to use an ultimate.
Đủ Nộ, đấu sĩ chờ thời cơ tung chiêu.|Rage full. Waiting for the right moment.
Đủ Nộ, bấm chân dung để tung tuyệt kỹ.|Rage full. Click a portrait to cast.
Đã gục|Down
Đang chờ tung chiêu|Cast queued
Đã nhận lệnh|Order received
1–5 Tuyệt chiêu   ·   A Tự động/Thủ công   ·   X / Tab ×1–×2   ·   Space / P Tạm dừng|1–5 Ultimate   ·   A Auto/Manual   ·   X / Tab Speed   ·   Space / P Pause
Đang tính kết quả…|Calculating results…
Card đồ họa bị ngắt khi dựng sân. Thử lại để dựng bản nhẹ hơn.|Graphics interrupted. Retry in low detail.
Không vào được trận luyện tập. Thử lại sau.|Could not start practice. Try again later.
Song Kiếm|Twin Blades
Nữ kiếm sĩ|Swordswoman
Khiên Mây|Rattan Shield
Lính Khiên Mây|Shield Guard
Cung Thủ|Archer
Thầy Thuốc|Healer
Thầy Thuốc Nam|Herbalist
Trống Trận|War Drummer
Nông Binh|Militia
Tăng Nhân|Monk
Phu Chèo Thuyền|Boatman
Giáo Dài|Pikeman
Hỏa Hổ|Fire Tiger
Lính Hỏa Hổ|Fire Tiger
Cô Đồng|Spirit Medium
Người Nhái|Diver
Đô Vật|Wrestler
Liên Châu|Twin Shot
Thần Cơ Sang|Hand Cannon
Thầy Địa Lý|Geomancer
Song Kiếm Loạn Vũ|Twin Blade Dance
Vạn Tiễn Tề Phát|Arrow Storm
Thiết Thuẫn Trận|Iron Shield Wall
Chiêu Hồn|Spirit Call
Giáo Bổ Thiên|Sky Splitter
Liên Châu Tiễn|Rapid Volley
Xung kích và hỏa lực|Charge and Fire
Tuyệt kỹ|Ultimate
Hai kiếm là để soi gương cả hai bên.|Two blades. Two mirrors.
Ta đứng thế này có đẹp không?|How do I look from here?
Chém gió ta cũng dùng hai tay.|Even my boasting takes two hands.
Ai vừa khen ta đấy? Không ai à?|Who praised me? Nobody?
Băng bó thế này có hợp với ta không?|Do these bandages suit me?
Xin đừng để sẹo trên mặt.|Please, no scars on my face.
Vết xước này nhìn cũng phong trần.|This scratch gives me character.
Đi khập khiễng mà vẫn duyên, nhỉ?|Still graceful with a limp, eh?
Hết bạc à? Bán tranh vẽ ta đi.|Out of silver? Sell my portrait.
Bán gì thì bán, đừng bán gương của ta.|Sell anything but my mirror.
Ta nhận lương bằng lời khen cũng được.|I accept compliments as payment.
Trận lớn mới xứng với ta.|At last, a match worthy of me.
Cúp sáng thế, chắc soi gương được.|That cup could double as a mirror.
Cả sân sẽ nhìn ta. Như mọi khi.|All eyes on me. As usual.
Bán nhanh|Quick sell
Báo nhân tài|Talent alerts
Bản lưu mùa giải|Season save
Bản lưu riêng · V6B|Local save · V6B
Bảng cuối mùa|Final standings
Bảng công cáo|Notice board
Bắt đầu lại?|Start over?
Bỏ di sản chưa trao?|Discard unassigned legacies?
Bỏ qua chiêu mộ?|Skip recruitment?
Chiến thuật ·|Tactics ·
Chiến thuật đội|Team tactics
Chưa thể áp dụng đội hình này.|This lineup cannot be applied yet.
Chọn một người khỏe để đặt vào ô này.|Choose a healthy fighter for this slot.
Chọn người thứ năm|Choose a fifth fighter
Chọn người vào đội trước.|Add a fighter to your team first.
Chọn nhận hoặc từ chối từng đấu sĩ trước.|Accept or decline each fighter first.
Chọn thẻ|Choose card
Chọn vị trí khác hợp lệ. Đội được ra sân tối đa|Choose another valid position. Lineup limit
Chợ chưa mở|Market closed
Cần giữ bạc để tuyển người thứ năm.|Reserve enough silver to recruit a fifth fighter.
Di sản trong phủ|House legacies
Dự toán tuần|Budget for week
Ghi danh đại hội|Tournament registration
Ghi nhận khi thử|Trial notes
Giá chốt ·|Final price ·
Giữ thêm một mùa?|Keep for another season?
Hoàn tất cuộc đấu đang dở trước khi luyện tập.|Finish the current match before training.
Huy hiệu Long Vân|Long Vân crest
Hãy áp dụng hoặc hủy nháp trước.|Apply or discard the draft first.
Không lưu được quyền mở bộ. Quyền được giữ tới khi đóng trang.|Could not save the unlock. It lasts until you close this page.
Không lưu được tùy chọn hiển thị.|Could not save display settings.
Không nhập được bản lưu|Could not import save
Không vào được trận|Could not start battle
Ký với|Sign
Kết thúc tập luyện?|End practice?
Luyện tập|Practice
Luyện tập ·|Practice ·
Làm mới Chợ?|Refresh the market?
Lập phủ mới?|Found a new House?
Lịch mùa|Season schedule
Lịch sử|History
Mùa 1 · Lịch thi đấu|Season 1 · Fixtures
Nhiệm vụ mùa|Season quests
Nhân tài trong Chợ|Market prospects
Nhận thua 0–2?|Forfeit 0–2?
Nhận thua?|Forfeit?
Nhập bản lưu?|Import save?
Nâng|Upgrade
Phần thưởng đại hội|Tournament rewards
Quy tắc xếp hạng|Ranking rules
Rời ván đang đấu?|Leave the current round?
Sang mùa|Advance to season
So chỉ số|Compare stats
So sánh đấu sĩ|Compare fighters
Sổ truyện|Story log
Sổ tuần|Report for week
Thiếu|Short by
Thoát game?|Quit game?
Thành tích cá nhân|Individual records
Thám Báo cấp|Scouting Lv.
Thẻ phát triển|Growth cards
Tin trong phủ|House news
Tiền tích góp của quân sư|Advisor’s savings
Trao cho|Give to
Trao di sản|Pass on a legacy
Trao hoặc bỏ các di sản còn lại trước.|Assign or discard the remaining legacies first.
Truyền nghề ·|Mentorship ·
Trận thử V6B|V6B exhibition
Trận thử · 5 đấu 5|Exhibition · 5v5
Tuần thử đã kết thúc.|The trial week has ended.
Tìm|Find
V6B · Một tuần ở Long Vân|V6B · A week in Long Vân
Vinh danh · Tuần|Honors · Week
Việc cần làm|Tasks
Xác nhận truyền nghề?|Confirm mentorship?
Đã lưu vào nháp|Draft saved
Đã mở khóa Vân Du|Travel unlocked
Đã tải tiến độ mới từ tab khác.|Loaded updated progress from another tab.
Đã xếp vào nháp · Áp dụng để chốt|Added to draft · Select Apply to confirm
Đã đồng bộ từ tab khác|Synced from another tab
Đón|Welcome
Đấu sĩ trong phủ|House fighters
Đấu sĩ ·|Fighter ·
Đề nghị hỏi mua|Transfer offer
Đội hình chưa rõ|Lineup unknown
Đội hình chưa áp dụng|Lineup changes pending
Đội ra sân|Starting lineup
Đội đã đầy. Cần một chỗ trống để nhận người.|Team full. Free up a slot to add a fighter.
Lập phủ|Found a House
Tiếp tục phủ|Continue
Cài đặt|Settings
Danh xưng|Title
Tên phủ|House name
Tên ngẫu nhiên|Random name
Huy hiệu|Crest
Bộ khởi đầu|Starter roster
Còn khóa|Locked
Hướng dẫn · 3 trận tập|Tutorial · 3 practice matches
Thay bản lưu mùa giải?|Overwrite your season save?
Chào mừng về phủ|Welcome to your House
Mở Chợ|Open market
Trước trận đầu|Before your first match
Xem đội hình|View lineup
Mở Đội hình|Open lineup
Tắt hướng dẫn|Disable tutorial
Hoàn tất hướng dẫn|Finish tutorial
Để sau|Later
Rương gỗ|Wooden chest
Rương đồng|Bronze chest
Rương bạc|Silver chest
Rương vàng|Gold chest
Rương nhập môn|Tutorial chest
Rương lập phủ|Founder's chest
Mở rương|Open chest
Về phủ|Return home
Vào phủ|Enter House
Xem tổng kết|View summary
Giải Làng|Village League
Giải Huyện|District League
Giải Trấn|Provincial League
Đại Việt　 /　 Giải Làng|Đại Việt / Village League
Đang tải tài nguyên…|Loading assets…
Đang mở võ phủ…|Opening your House…
Đang tải hình giao diện…|Loading interface…
Đang dựng sân đấu…|Preparing the arena…
Đang mở menu…|Opening menu…
Không tải được cảnh sân Phủ.|Could not load the courtyard.
Sân đấu báo lỗi.|Arena error.
Lỗi nạp hình.|Could not load images.
Thử lại|Retry
Thoát|Exit
Âm thanh|Sound
Âm lượng tổng|Master volume
Nhạc nền|Music
Hiệu ứng trận đấu|Battle effects
Âm thanh giao diện|Interface sounds
Bật âm thanh|Unmute
Tắt âm thanh|Mute
Nghe thử nhạc|Preview music
Mặc định âm thanh|Reset audio
Thay đổi có hiệu lực ngay trên máy này.|Changes take effect immediately on this device.
Trình duyệt chưa lưu được thiết lập. Bản nháp vẫn giữ trong phiên này.|Settings could not be saved. Your draft is available for this session.
Chưa lưu được tiến độ. Hãy kiểm tra dung lượng lưu rồi bấm Tiếp.|Progress could not be saved. Check available storage, then select Continue.
Chưa lưu được tiến độ. Hãy kiểm tra dung lượng lưu rồi thử lại.|Progress could not be saved. Check available storage and try again.
Chưa lưu được thẻ. Hãy thử lại.|Could not save the card. Try again.
Không thể chọn cả hai nhánh|Choose only one path
Không thể dùng chiêu chủ động|Active skill unavailable
Không thể tung tuyệt chiêu|Ultimate unavailable
Không thể dùng lúc này|Unavailable right now
Không thể đổi nhà|Cannot change buildings
Không thể đổi bảo vật|Cannot change relics
Sau khi sang mùa, bạn không thể đổi lại quyết định nhân sự.|Roster decisions are final once the next season begins.
Không đủ bạc|Not enough silver
Lưu|Save
Lưu game|Save game
Thoát game|Quit game
Tiếp tục|Continue
Tiếp|Continue
Quay lại|Back
Bỏ qua|Skip
Hủy|Cancel
Huỷ|Cancel
Đóng|Close
Có|Yes
Không|No
Đồng ý|Accept
Xác nhận|Confirm
Áp dụng|Apply
Chọn|Select
Xong|Done
Bật|On
Tắt|Off
Nhận|Claim
Nhận thưởng|Claim reward
Phần thưởng|Rewards
Phủ|House
Phủ chủ|House Master
Đội hình|Lineup
Đấu sĩ|Fighter
Dự bị|Reserves
Đối thủ|Opponent
Chợ|Market
Ngân khố|Treasury
Cơ sở|Facilities
Tĩnh Thất|Meditation Hall
Nhiệm vụ|Quests
Giải đấu|League
Lịch thi đấu|Fixtures
Bảng xếp hạng|Standings
Bách khoa|Encyclopedia
Quân sư|Advisor
Hướng dẫn|Tutorial
Phím tắt|Shortcuts
Chi tiết|Details
Tuyển|Recruit
Nâng cấp|Upgrade
Lên cấp|Level up
Cấp|Level
Hạng|Rank
Tuần|Week
Mùa|Season
Ván|Round
Tứ kết|Quarterfinals
Bán kết|Semifinals
Chung kết|Final
Tổng kết mùa|Season summary
Mùa mới|New season
Xuất trận|Deploy
Vào trận|Start battle
Tạm dừng|Pause
Thắng|Win
Thua|Loss
Hòa|Draw
Chiến thắng|Victory
Thất bại|Defeat
Chiến thuật|Tactics
Giữ khoảng cách|Keep distance
Dồn một đích|Focus fire
Dồn một địch|Focus fire
Đánh nhiều đích|Multi-target
Không đánh lan|No splash damage
Thiên phú|Talent
Tiềm năng|Potential
Phong độ|Form
Thể trạng|Fitness
Tuyệt Học|Mastery
Luyện Chiêu|Skill training
Tinh Thông|Proficiency
Tốc Hồi|Cooldown recovery
Tụ Khí|Gather energy
Chủ động|Active
Nội tại|Passive
Tuyệt chiêu|Ultimate
Máu|HP
Công|ATK
Giáp|Armor
Tầm đánh|Range
Tốc đánh|Attack speed
Tốc chạy|Move speed
Hồi nộ|Rage recovery
Tỉ lệ chí mạng|Crit chance
Sát thương chí mạng|Crit damage
Né tránh|Evasion
Sát thương|Damage
bạc|silver
Hiệu ứng tại điểm phối hợp|Effect at the combo point
Cộng vào nhánh đang dùng.|Adds to the current path.
Chủ động hồi nhanh hơn.|Reduces active skill cooldown.
`.trim().split('\n')){
 const [vi,english]=row.split('|')
 messages.set(vi.toLowerCase(),english)
 if(/[.!?]$/.test(vi))messages.set(vi.slice(0,-1).toLowerCase(),english.replace(/[.!?]$/,''))
}
const additional=new Map()
for(const [vi,value] of Object.entries(window.gsEnglish?.additional||{})){
 additional.set(vi.toLowerCase(),value)
 if(vi.endsWith('.'))additional.set(vi.slice(0,-1).toLowerCase(),value.replace(/\.$/,''))
}
for(const [vi,value] of Object.entries(window.gsEnglish?.reviewed||{})){
 messages.set(vi.toLowerCase(),value)
 if(vi.endsWith('.'))messages.set(vi.slice(0,-1).toLowerCase(),value.replace(/\.$/,''))
}
// Journey outcomes insert a fighter's given name, sometimes twice.
// Index by opening word to avoid scanning every story for each HUD update.
const travel=new Map(),travelInside=new Map()
for(const [vi,value] of messages){
 if(vi.startsWith('{a}'))travel.set(vi,value)
 else if(vi.includes('{a}')){
  const first=vi.split(' ')[0]
  if(!travelInside.has(first))travelInside.set(first,[])
  travelInside.get(first).push({head:vi.split('{a}')[0],vi,value})
 }
}

const slots=[]
for(const [vi,value] of messages){
 const slot=vi.match(/\{[bcvm]\}/)?.[0]
 if(slot){
  const [head,tail]=vi.split(slot)
  slots.push({head,tail,slot,value})
 }
}

delete window.gsEnglish
const pieces=/([\n]+|\s*[·›→]\s*|(?<=[.!?;])\s+|:\s+)/
function extended(t){
 const label=additional.get(t.toLowerCase())
 if(label)return label
 if(t.length>1600)return null
 const parts=t.includes(' · ')?t.split(/( · )/):t.split(pieces)
 if(parts.length>1){
  const result=parts.map((part,i)=>i%2||!part.trim()?part:lookup(part)||part).join('')
  if(result!==t)return result
 }
 const name=t.match(/^(.+?)\s+\(([\d.,]+)\s*(nộ|giây|s)\)$/i)
 if(name)return (lookup(name[1])||name[1])+' ('+name[2].replace(',','.')+(name[3]==='nộ'?' rage':'s')+')'
 const prefix=t.match(/^([AB] · |[+−-]?\d+(?:[.,]\d+)?%?\s+)(.+)$/)
 if(prefix)return prefix[1]+(lookup(prefix[2])||prefix[2])
 return null
}

function lookup(s){
 if(s.trim()==='Kỹ năng')return 'Skills'
 const t=s.trim(), m=messages.get(t.toLowerCase())
 if(m)return t===t.toUpperCase()?m.toUpperCase():m
 const lower=t.toLowerCase()
 const exact=additional.get(lower)
 if(exact)return exact
 // Fighter profile. Skill cooldowns and rage costs are separate highlighted nodes.

 const heading=t.match(/^(Nội tại|Chủ động|Tuyệt chiêu) · (.+?) \($/)
 if(heading)return lookup(heading[1])+' · '+(lookup(heading[2])||heading[2])+' ('
 const quantity=(n,unit,plural=unit+'s')=>n+' '+(n==='1'?unit:plural)
 for(const [pattern,render] of [
  [/^Cần đủ (\d+) mùa trọn tại phủ để truyền nghề và để lại XP\.$/,(_,n)=>'A fighter must spend '+quantity(n,'full season')+' with this House to mentor another fighter and pass on XP.'],
  [/^Truyền nghề · (\d+)\/(\d+) mùa$/,(_,n,total)=>'Mentorship · '+n+'/'+quantity(total,'season')],
  [/^Cần giữ ít nhất (\d+) đấu sĩ\.$/,(_,n)=>'Keep at least '+quantity(n,'fighter')+' in your House.'],
  [/^Bán được sau (\d+) tuần$/,(_,n)=>'Can sell in '+quantity(n,'week')],
  [/^(\d+) ván tuần này$/,(_,n)=>quantity(n,'round')+' this week'],
  [/^Mốc thẻ cấp (\d+)$/,'Next card at Lv. $1'],
  [/^Luyện \+([\d.,]+) XP ≤ tuần (\d+)$/,'Training +$1 XP by week $2'],
  [/^(\d+) trận · (\d+) ván · (\d+) Công đầu$/,(_,m,r,n)=>quantity(m,'match','matches')+' · '+quantity(r,'round')+' · '+quantity(n,'MVP award')],
  [/^(\d+) mùa · (\d+) lần lên hạng · (\d+) cúp(.*)$/,(_,s,p,c,rest)=>quantity(s,'season')+' · '+quantity(p,'promotion')+' · '+quantity(c,'cup')+rest.split(' · ').map(x=>x?(lookup(x)||x):'').join(' · ')],
  [/^Kế tục · (.+)$/,'Successor · $1']
 ])if(pattern.test(t))return t.replace(pattern,render)
 const upgrade=t.match(/^Sau khi giữ lương, còn đủ bạc nâng (.+?) lên cấp (\d+)\.$/)
 if(upgrade)return 'After wages, you can afford to upgrade '+(upgrade[1]==='Thám Báo'?'':'the ')+(lookup(upgrade[1])||upgrade[1])+' to Lv. '+upgrade[2]+'.'
 const pick=t.match(/^Bấm nút Chọn thẻ ở thanh đáy Phủ \(hoặc chấm đỏ ở Đội hình\) để chọn cho (.+)\.$/)
 if(pick)return 'To pick a card for '+pick[1]+', select Choose card at the bottom of the House screen or the red dot in Lineup.'
 const offer=t.match(/^Giá thị trường ([\d.,]+) bạc$/)
 if(offer)return 'Market value: '+offer[1].replaceAll('.',',')+' silver'
 const premium=t.match(/^(Cao hơn|Thấp hơn) (\d+%)$/)
 if(premium)return premium[2]+(premium[1]==='Cao hơn'?' above market':' below market')
 const recruit=t.match(/^Tuyển đủ (\d+) người$/)
 if(recruit)return 'Recruit a team of '+recruit[1]
 const rescue=t.match(/^Bấm để nhận ([\d.,]+) bạc tiền tích góp của quân sư\.$/)
 if(rescue)return 'Click to receive '+rescue[1].replaceAll('.',',')+' silver from the Advisor’s savings.'
 const lineup=t.match(/^Đội hình (\d+\s*\/\s*\d+)$/i)
 if(lineup)return 'Lineup '+lineup[1]
 const match=t.match(/^Trận( tập)? (\d+(?:\/\d+)?)$/i)
 if(match)return (match[1]?'Practice match ':'Match ')+match[2]
 const unit=name=>lookup(name)||name
 const range=t.match(/^(.+?) (?:đánh được từ xa|là người đánh xa)\. Ván sau thử đặt phía sau\.$/)
 if(range)return 'The '+unit(range[1])+' can attack from range. Try placing them in the back row next round.'
 const hits=t.match(/^(.+?) đã đánh được (\d+) đòn trước lần đầu bị đánh\.$/)
 if(hits)return 'The '+unit(hits[1])+' landed '+hits[2]+(hits[2]==='1'?' hit':' hits')+' before taking damage.'
 const swap=t.match(/^Đổi (.+?) với (.+?)\.(?: Hai người sẽ đổi chỗ\.)?$/)
 if(swap)return 'Swap the '+unit(swap[1])+' with the '+unit(swap[2])+'.'
 const back=t.match(/^Đưa (.+?) về hàng sau\.$/)
 if(back)return 'Move the '+unit(back[1])+' to the back row.'
 const next=t.match(/^(.+?) cũng cần đứng sau\. Chọn một ô (trống )?ở hàng sau\.( Hai người sẽ đổi chỗ\.)?$/)
 if(next)return 'The '+unit(next[1])+' also needs cover. Choose '+(next[2]?'an empty':'a')+' back-row slot.'+(next[3]?' They will swap places.':'')
 const unlocked=t.match(/^Đã mở (.+) cho lần lập phủ sau\.$/)
 if(unlocked)return unit(unlocked[1])+' unlocked for your next House.'
 const outcome=travel.get(lower.replace(/^\S+/, '{a}'))
 if(outcome)return outcome.replaceAll('{a}',()=>t.split(' ')[0])
 const candidates=travelInside.get(lower.split(' ')[0])
 if(candidates)for(const {head,vi,value} of candidates){
  if(!lower.startsWith(head))continue
  const name=t.slice(head.length).match(/^[\p{L}\p{M}-]+/u)?.[0]
  if(name&&vi.replaceAll('{a}',name.toLowerCase())===lower)return value.replaceAll('{a}',()=>name)
 }
 const quoted=t.match(/^“(.+)”$/)
 if(quoted)return '“'+(lookup(quoted[1])||quoted[1])+'”'
 // Keep complete card and talent descriptions intact before splitting sentences.
 if(!t.includes('\n')){
  const card=t.match(/^(\d+\/\d+) (.+)$/)
  if(card)return card[1]+' '+(lookup(card[2])||card[2])
  const detail=t.match(/^([^·:]+?) · (\d+\/\d+) (.+)$/)
  if(detail)return (lookup(detail[1])||detail[1])+' · '+detail[2]+' '+(lookup(detail[3])||detail[3])
  const skill=t.match(/^([^·:]+ · [^:]+): (.+)$/)
  if(skill)return (lookup(skill[1])||skill[1])+': '+(lookup(skill[2])||skill[2])
  if(t.includes('. ')&&!t.includes(' · ')){
   const ends=[...t.matchAll(/\. /g)]
   for(const {index} of ends){
    const head=t.slice(0,index+1).toLowerCase(),value=messages.get(head)||additional.get(head)
    if(value){
     const tail=t.slice(index+2)
     return value+' '+(lookup(tail)||tail)
    }
   }
   const split=t.match(/^(\p{Lu}\p{L}*(?: \p{Lu}\p{L}*){0,4}) (\p{Lu}\p{L}* .+)$/u)
   if(split&&messages.has(split[1].toLowerCase())){
    const body=lookup(split[2])
    if(body)return lookup(split[1])+' · '+body
   }
  }
 }

 // Preserve whole skill descriptions, including any semicolons.
 const lines=t.includes('\n')?t.split(/(\n+)/):t.split(/(:\s+)/)
 if(lines.length>1)return lines.map((s,i)=>i%2?s:lookup(s)||s).join('')
 for(const {head,tail,slot,value} of slots){
  if(lower.startsWith(head)&&lower.endsWith(tail)&&lower.length>head.length+tail.length)
   return value.replace(slot,()=>t.slice(head.length,t.length-tail.length))
 }

 for(const [pattern,replacement] of [
  [/^(\d+) bậc$/,'$1 ranks'],[/^Bậc (\d+)$/,'Rank $1'],
  [/^(\d+) nhát$/,'$1 strikes'],[/^(\d+) tầng$/,'$1 stacks'],
  [/^(\d+) mũi$/,'$1 arrows'],[/^(\d+) địch$/,'$1 enemies'],
  [/^([+−-]?[\d.,]+%?) (Công|công)$/,'$1 ATK'],
  [/^([+−-]?[\d.,]+%?) giáp$/,'$1 armor'],
  [/^([+−-]?[\d.,]+%?) nộ$/,'$1 rage'],
  [/^(\d+) điểm$/,'$1 pts'],[/^([\d.]+) người$/,'$1 fighters']
 ])if(pattern.test(t))return t.replace(pattern,replacement)

 const timed=t.match(/^(.+) (\([\d.,]+s\))$/)
 if(timed&&messages.has(timed[1].toLowerCase()))return messages.get(timed[1].toLowerCase())+' '+timed[2]
 const ranked=t.match(/^([^·\n]+) ([IVX]+)$/)
 if(ranked&&!ranked[1].includes(' + '))return (lookup(ranked[1])||ranked[1])+' '+ranked[2]
 const overwrite=t.match(/^Tiến độ của (.+) sẽ được thay bằng phủ (.+)\.$/)
 if(overwrite)return 'Replace the progress of '+overwrite[1]+' with the new House '+overwrite[2]+'?'
 for(const [re,repl] of [
 // Season summaries, objectives, market quotes and ranked matches.
 [/^Tổng kết mùa (\d+)$/i,'Season $1 summary'],
 [/^Bắt đầu mùa (\d+)$/i,'Start season $1'],
 [/^Sang mùa (\d+)\?$/,'Start season $1?'],
 [/^Còn (\d+) quyết định$/i,(_,n)=>n==='1'?'1 decision left':n+' decisions left'],
 [/^Người trong phủ ([\d /]+)$/i,'Roster $1'],
 [/^([\d /]+) người trong phủ$/,'Roster $1'],
 [/^(\d+)\s*\/\s*(\d+) người$/,'$1 / $2 fighters'],
 [/^(\d+) tuổi$/,'Age $1'],[/^Tới (\d+) tuổi$/,'Until age $1'],
 [/^(\d+) đấu sĩ$/,(_,n)=>n==='1'?'1 fighter':n+' fighters'],
 [/^(\d+) ứng viên$/,'$1 candidates'],
 [/^(\d+) đề nghị hỏi mua tại Chợ$/,(_,n)=>n==='1'?'1 transfer offer in the Market':n+' transfer offers in the Market'],
 [/^Chọn (\d+) người$/i,'Choose $1 fighters'],
 [/^([\d.]+) bạc phí$/,'Fee $1 silver'],
 [/^Phí ký ([\d.]+) bạc$/,'Signing fee $1 silver'],
 [/^Thiếu ([\d.]+) bạc$/,'Need $1 more silver'],
 [/^Hạng (\d+) \/ (\d+)$/,'Rank $1 / $2'],
 [/^Kém đầu bảng (\d+) điểm$/,(_,n)=>n+(n==='1'?' point':' points')+' behind the leader'],
 [/^Kết thúc giải trong top (\d+)$/,'Finish in the top $1'],
 [/^Dự bị đầu mùa chơi (\d+) cuộc mỗi người$/,'Give each season-opening reserve $1 appearances'],
 [/^Tuần đủ tiền trả (\d+) kỳ lương$/,'Weeks with enough silver for $1 payrolls'],
 [/^(Thắng|Hòa|Thua) (\d+ – \d+)$/,(_,k,n)=>lookup(k)+' '+n],
 [/^(.+) lên cấp (\d+)$/,'$1 reached Lv. $2'],
 [/^(.+) gia nhập phủ$/,'$1 joined the House'],
 [/^(.+) đã hồi phục$/,'$1 has recovered'],
 [/^(.+) bị thương$/,'$1 was injured'],
 [/^Giải nghệ cuối mùa (\d+)$/,'Retires at the end of season $1'],
 [/^Nghỉ (\d+) tuần hoặc nâng Y Quán để hồi$/,(_,n)=>'Rest for '+n+(n==='1'?' week':' weeks')+' or upgrade the Infirmary to recover'],
 [/^Cách hồi nhanh: Cho dự bị nghỉ (\d+) tuần hoặc nâng Y Quán\.$/,'For faster recovery, rest on the bench for $1 weeks or upgrade the Infirmary.'],
 [/^(\d+) mạng$/,'$1 kills'],[/^([+−-]\d+%) tổng chỉ số$/,'All stats $1'],
 [/^(Máu|Công|Giáp|Tốc đánh|Chí mạng|Phản đòn|Nguy cơ chấn thương|Vé sân nhà|Giá trị) ([+−-]?[\d.,]+%?)$/,(_,k,n)=>lookup(k)+' '+n.replace(',','.')],
 [/^Tăng (\d+) XP cho một đấu sĩ, tối đa cấp 60$/,'Grants one fighter $1 XP, up to level 60.'],
 [/^(\d+) nhiệm vụ$/,'$1 quests'],
 [/^Sách XP ([IVX]+) \+ Bình Tiềm Năng ([IVX]+)$/,'XP Manual $1 + Potential Potion $2'],
 [/^Túi bạc ([IVX]+) \+ Lệnh Thám Báo$/,'Silver Pouch $1 + Scouting Order'],
 [/^([+−-][\d.]+) bạc$/,(_,n)=>n.replaceAll('.',',')+' silver'],
 [/^Ô (\d+)$/,'Slot $1'],
 [/^(\d+) phủ$/,'$1 Houses'],
 [/^(\d+) lượt$/,(_,n)=>n==='1'?'1 turn':n+' turns'],
 [/^Còn (\d+) \/ (\d+) lượt$/,'$1 / $2 matches left'],
 [/^Dùng 1 lượt\s*·\s*Còn (\d+) \/ (\d+)$/,'Costs 1 attempt · $1 / $2 left'],
 [/^Cấp TB ([\d.,]+)$/,(_,n)=>'Avg. Lv. '+n.replace(',','.')],
 [/^Còn (\d+) điểm lên (.+)$/,(_,n,tier)=>n+(n==='1'?' point':' points')+' to '+(tier==='Bạc'?'Silver':lookup(tier)||tier)],
 [/^(Chưa xếp hạng|Hạng \d+|TRẬN XẾP HẠNG)\s*\/\s*(\d+v\d+)$/i,(_,k,n)=>lookup(k)+' / '+n],
 [/^Ta (\d+–\d+)$/,'Us $1'],
 [/^Cho dự bị nghỉ (\d+) tuần hoặc nâng Y Quán\.$/,(_,n)=>'Rest on the bench for '+n+(n==='1'?' week':' weeks')+' or upgrade the Infirmary.'],
 [/^(\d+) đề nghị hỏi mua$/,(_,n)=>n==='1'?'1 transfer offer':n+' transfer offers'],
 [/^(\d+%) Công\.$/i,'$1 ATK.'],
 [/^(\d+) thẻ cần chọn$/,(_,n)=>n==='1'?'1 card to choose':n+' cards to choose'],
 [/^Khoảng ([DCBAS]) – ([DCBAS])$/,'Estimated $1–$2'],
 [/^Rương hạng ([\d.]+)$/i,'Rank $1 chest'],
 [/^Gia nhập (.+)$/,'Joining $1'],
 [/^(\d+) món$/,'$1 items'],

 [/^Lại là phủ (.+)\. Năm ngoái uống hết chưa\?$/,'House $1, back again! Finished last year’s potions yet?'],
 [/^([\d.]+) bạc\/tuần$/,(_,n)=>n.replaceAll('.',',')+' silver/week'],
 [/^(\d+) lực$/,'$1 power'],
 [/^Vòng (\d+)$/,'Matchday $1'],
 [/^(\d+) đấu (\d+)$/,'$1v$2'],
 [/^Phí ([\d.]+) bạc$/,'Entry fee $1 silver'],
 [/^Thưởng vô địch ([\d.]+) bạc$/,'Champion’s prize $1 silver'],
 [/^Thưởng mỗi trận thắng ([\d.]+) bạc$/,'$1 silver per win'],
 [/^XP thắng \/ thua (.+)$/,'XP per win / loss $1'],
 [/^Chỉ số ([-+−\d.,]+%)$/,'Stats $1'],
 [/^Điều chỉnh ([-+−\d.,]+%)$/,'Modifier $1'],
 [/^Hồi ([\d.,]+) điểm % chỉ số, tối đa về mức gốc$/,(_,n)=>'Recover '+n.replace(',','.')+' percentage points, up to base stats'],
 [/^Tâm lý (\d\/5)$/,'Morale $1'],[/^Thể trạng (\d\/5)$/,'Fitness $1'],
 [/^Mất ([-+−\d.,]+%)$/,'Loss $1'],[/^Hồi ([-+−\d.,]+%)$/,'Recovery $1'],
 [/^(Máu|Công|Giáp|Tốc đánh|Tốc chạy) ([-+−\d.,]+%)$/,(_,k,n)=>lookup(k)+' '+n.replace(',','.')],
 [/^Cho ngồi dự bị nghỉ 1 tuần .* Nhà kho \[(.+?)\], hoặc chọn phương án hồi phong độ khi Phán xử\.$/,'Rest the fighter on the bench for a week to recover based on Morale, give them Lotus Tea from the Warehouse [$1], or choose a House ruling that restores form.'],
 [/^Đấu sĩ tự tăng chỉ số mỗi lần lên cấp; mốc gần nhất còn ([\d.,]+) XP tới thẻ cấp (\d+)\. Xen kẽ thẻ Kỹ năng và thẻ Chỉ số .+$/,'Fighters gain stats each time they level up. Your next card pick is $1 XP away at Lv. $2. You pick stat cards at levels 8, 14, 23, 33, 44, 53 and 58 and skill cards at the other milestones.'],
 [/^Mỗi mốc thẻ thường được đổi cả bộ 1 lần với ([\d.,]+) bạc .*Thuốc Lú từ Chợ Gò\.$/,'You can reroll each regular card selection once for $1 silver. Both Mastery paths are always available when you first choose. To switch later, buy a Forgetfulness Potion at Hill Market.'],
 [/^Nếu ngân khố xuống âm bạc, bấm chân dung Quân sư góc dưới trái Phủ để nhận ([\d.,]+) bạc tiền tích góp .+$/,'If your treasury falls below zero, click the Advisor’s portrait at the bottom left of the House screen to receive $1 silver from their savings. Available once per playthrough.'],
 [/^Vô địch được đón miễn phí 1 người trong 5 đấu sĩ vừa thi đấu về phủ; Á quân có quyền mua 1 người với ([\d.,]+) bạc\.$/,'Champions can recruit one of the five fighters for free. Runners-up can sign one for $1 silver.'],
 [/^Nhà kho \[(.+?)\] · Thuốc, Kỷ vật & Bảo vật$/,'Warehouse [$1] · Remedies, keepsakes & relics'],
 [/^Bấm biểu tượng Nhà kho ở góc dưới trái \(phím (.+?)\) để kéo thả vật phẩm trực tiếp lên chân dung đấu sĩ\.$/,'Click the Warehouse icon at the bottom left or press $1, then drag an item onto a fighter’s portrait.'],
 [/^Bấm để nhận ([\d.,]+) bạc tiền tích góp của quân sư\.$/,'Click to receive $1 silver from your Advisor’s savings.'],

 [/^Xếp đội ([\d/]+)\s*·\s*(\d+) lực$/,'Formation $1 · $2 power'],
 [/^Chiến thuật đội · (.+?)\s*›$/,(_,name)=>'Team tactics · '+(lookup(name)||name)+' ›'],
 [/^Nhanh · Ván (\d+)$/,'Quick · Round $1'],
 [/^Lực trên sân · (\d+)$/,'Field power · $1'],
 [/^Nhiệm vụ ([\d/]+)$/,'Quests $1'],
 [/^([+−-][\d.]+) bạc$/,'$1 silver'],
 [/^Phủ ([\p{L}0-9][\p{L}\p{M}0-9 -]*)$/u,'House $1'],
 [/^Kỳ nhân Vân Du · (.+)$/,'Travel heroes · $1'],
 [/^Hạng (.+) · (\d+) vòng · Bằng điểm đầu bảng$/,'Rank $1 · $2 rounds · Tied for first'],
 [/^XP dự bị ngoài Tĩnh Thất · (.+)$/,'Reserve XP outside Meditation Hall · $1'],
 [/^Sức chứa · (.+) người$/,'Capacity · $1 fighters'],
 [/^Nâng cấp · (.+) bạc$/,'Upgrade · $1 silver'],
 [/^Do thám · Phủ (.+)$/,'Scout · House $1'],
 [/^([\d /]+) · (\d+) điểm$/,'$1 · $2 pts'],
 [/^Xem công trình · Nâng (.+) bạc$/,'View facility · Upgrade $1 silver'],
 [/^([\d/]+)\s*·\s*(\d+) lực$/,'$1 · $2 power'],
 [/^Thiếu (\d+) Nộ$/,'Need $1 rage'],
 [/^Cần (\d+) Nộ để dùng tuyệt kỹ này\.$/,'This ultimate costs $1 rage.'],
 [/^Cần Thám Báo cấp (\d+)$/,'Requires Scouting Lv. $1'],
 [/^Mùa (\d+) · Tuần ([\d/]+)$/,'Season $1 · Week $2'],
 [/^Hạng (\d+) · (\d+) điểm$/,'Rank $1 · $2 pts'],
 [/^Lực tham khảo · (.+)$/,'Power · $1'],
 [/^Phong độ (\d+%)$/,'Form $1'],
 [/^Chọn thẻ · (\d+)$/,'Pick cards · $1'],
 [/^([\d.]+) bạc$/,(_,n)=>n.replaceAll('.',',')+' silver'],
 [/^Không tải được ảnh (.+)$/,'Could not load image $1'],
 [/^Không tải được phông chữ (.+)$/,'Could not load font $1'],
 [/^Mạnh thêm (\d+%)$/,'Power +$1'],
 [/^Giảm (\d+%) thời gian hồi$/,'Cooldown −$1'],
 [/^Hoàn (\d+) nộ$/,'Restore $1 rage'],
 [/^(\d+%) HP tối đa$/,'$1 max HP'],
 [/^Làn (\d+)$/,'Lane $1'],
 [/^Còn thiếu (\d+) người\. Chọn đủ ba người\.$/,'Choose $1 more to field three fighters.'],
 [/^(\d+%) công$/i,'$1 ATK'],
 [/^(\d+) nộ$/,'$1 rage'],
 [/^(\d+) bạc$/,'$1 silver'],
 [/^(\d+) địch phụ$/,'Secondary targets: $1'],
 [/^(\d+(?:,\d+)?) giây$/,'$1 s']
 ])if(re.test(t))return t.replace(re,repl).replace(/^(\d+),(\d+) s$/,'$1.$2 s')
 if(t.startsWith('Tuyệt kỹ · '))return 'Ultimate · '+(lookup(t.slice('Tuyệt kỹ · '.length))||t.slice('Tuyệt kỹ · '.length))
 const level=t.match(/^(.+) · Cấp (\d+)$/)
 if(level&&messages.has(level[1].toLowerCase()))return messages.get(level[1].toLowerCase())+' · Lv. '+level[2]
 const prefix=t.match(/^(Bán nhanh|Ký với|Trao cho|Thám Báo cấp|Dự toán tuần|Sổ tuần|Sang mùa|Vinh danh · Tuần|Lịch mùa|Chọn thẻ|Chiến thuật ·|Luyện tập ·|Đấu sĩ ·|Truyền nghề ·) (.+)$/)
 if(prefix&&!prefix[2].includes(' · '))return (messages.get(prefix[1].toLowerCase())||prefix[1])+' '+(lookup(prefix[2])||prefix[2])
 const numbered=t.match(/^(Tuần|Mùa|Cấp|Hạng|Ván) (\d+)$/i)
 return numbered?messages.get(numbered[1].toLowerCase())+' '+numbered[2]:extended(t)
}
const attrs=['data-tip','title','aria-label','alt','placeholder','aria-description']
const originals=new WeakMap(), frames=new WeakSet(), observers=new WeakMap()
function change(node,a){
 const current=a?node.getAttribute(a):node.nodeValue
 const saved=originals.get(node)?.get(a)
 if(saved&&current===saved.result){
  if(en)return
  originals.get(node).delete(a)
  if(a)node.setAttribute(a,saved.source)
  else node.nodeValue=saved.source
  return
 }
 if(saved)originals.get(node).delete(a)
 if(!en||!current?.trim())return
 const word=current.trim()
 let translation=lookup(word)
 // The ranked board uses Vietnamese thousands separators even in English.
 if(!a&&node.parentElement?.closest('.pvpV2,.gsRankLog')&&!node.parentElement.closest('.nameP,.bigName,.teamP')){
  translation=(translation||word).replace(/\b\d{1,3}(?:\.\d{3})+\b/g,n=>n.replaceAll('.',',')).replace(/^(Avg\. Lv\. )?(\d+),(\d{1,2})$/,(_,label,n,d)=>(label||'')+n+'.'+d)
 }
 if(!translation||word===translation)return
 const result=current.replace(word,()=>translation)
 if(!originals.has(node))originals.set(node,new Map())
 originals.get(node).set(a,{source:current,result})
 if(!a&&node.parentElement?.tagName==='OPTION'&&!node.parentElement.hasAttribute('value'))node.parentElement.value=node.parentElement.value
 if(a)node.setAttribute(a,result)
 else node.nodeValue=result
}
const skip='script,style,textarea,[contenteditable],[translate=no]'
function walk(n){
 if(n.nodeType===3){change(n,null);return}
 if(n.nodeType!==1||n.matches(skip))return
 for(const a of attrs)if(n.hasAttribute(a))change(n,a)
 if(n.tagName==='IFRAME'){
  const attach=()=>{try{observe(n.contentDocument)}catch{}}
  if(!frames.has(n)){frames.add(n);n.addEventListener('load',attach)}
  attach()
 }
 for(const child of n.childNodes)walk(child)
}
function controls(){
 return '<div class="pair gsLanguage" role="group" aria-label="Ngôn ngữ"><span class="caption">Ngôn ngữ</span><div class="line" translate="no">'+
 ['vi','en'].map(code=>'<button type="button" data-gs-lang="'+code+'" lang="'+code+'" aria-pressed="'+(en===(code==='en'))+'">'+(code==='vi'?'Tiếng Việt':'English')+'</button>').join('')+'</div></div>'
}
// The opening movie contains burnt-in titles. Anchor the replacement to
// the contained 1920×1080 picture, including on ultrawide displays.
function captionFilm(doc){
 const film=doc.getElementById('intro-film')
 if(!film||doc.getElementById('gs-caption'))return
 const cues=[
  [.46,3.85,'After more than a century of war,'],
  [4.1,6.55,'eight kingdoms forged a pact.'],
  [7.48,11.85,'For generations, Đại Việt has honored the martial arts.'],
  [12.8,15.72,'Every four years, the arena opens.'],
  [16.12,19.98,'Champions of eight kingdoms vie for the crown.'],
  [20.21,22.15,'One fighter steps into the ring.'],
  [22.15,24.18,'A whole nation stands behind them.'],
  [24.55,26.92,'And you…'],
  [27.48,31.15,'Your father left you a House on the brink of ruin.'],
  [31.52,33.76,'Only three remain.'],
  [33.92,36.64,'Three years until the tournament.']
 ]
 const layer=doc.createElement('div')
 layer.id='gs-caption'
 layer.setAttribute('translate','no')
 layer.innerHTML='<div></div><span>HOUSES OF THE EIGHT KINGDOMS</span>'
 film.after(layer)
 const line=layer.firstElementChild,seal=layer.lastElementChild
 function paint(t){
  const cue=cues.find(([start,end])=>start<=t&&t<end)
  if(line.textContent!==(cue?.[2]||''))line.textContent=cue?.[2]||''
  line.hidden=t>=36.75
  seal.hidden=t<36.75
 }
 function sync(){paint(film.currentTime)}
 for(const event of ['seeked','loadeddata','timeupdate','play','pause'])film.addEventListener(event,sync)
 if(film.requestVideoFrameCallback){
  function frame(_,meta){
   paint(meta.mediaTime)
   if(film.isConnected)film.requestVideoFrameCallback(frame)
  }
  film.requestVideoFrameCallback(frame)
 }
 sync()
}

function observe(doc){
 if(!doc?.documentElement)return
 if(!observers.has(doc)){
  captionFilm(doc)
  const style=doc.createElement("style");style.textContent=`#gs-caption{display:none;position:absolute;inset:0;margin:auto;width:min(100vw,177.777778vh);height:min(56.25vw,100vh);pointer-events:none;text-align:center;color:#163e33;font:700 min(2.55vw,4.53vh)/1.2 "Noto Serif",Georgia,serif}
html[lang=en] #gs-caption{display:block}
#gs-caption>div{position:absolute;inset:82% 0 0;padding-top:4.6%;background:linear-gradient(transparent,#fcf9f1 37%,#fcf9f1 78%,#faf8f0)}
#gs-caption>span{position:absolute;left:2.3%;width:41%;top:39.5%;padding:1.4% 0;color:#795334;font-size:51%;letter-spacing:.1em;background:linear-gradient(90deg,transparent,#f6f7fb 9% 91%,transparent)}
html[lang=en] #story-screen .story-controls{bottom:1%;z-index:2}
html:root[lang=en] #game.manor .qs-home::after{content:"Advisor"}
.gsLanguage{display:flex;align-items:center;justify-content:space-between;gap:.5em}
.gsLanguage .line{display:flex;gap:0}
.gsLanguage button[data-gs-lang]{font:600 1em/1.25 sans-serif;background:#f5ebd6;color:#303329;border:1px solid #c4ab7d;min-width:6.8em;padding:.45em .75em;cursor:pointer;border-radius:0}
.gsLanguage button[data-gs-lang][aria-pressed=true]{background:#154f43;color:#fff6dd;border-color:#154f43;box-shadow:inset 0 0 0 2px #154f43,inset 0 0 0 3px #cfb886}
.gsLanguage button[data-gs-lang]:hover{border-color:#963b23}
#settings-dialog .gsLanguage{margin:1em 0}
#settings-dialog .gsLanguage .caption{font-weight:600}
dialog.preferences:has(.gsLanguage) .body.stack{gap:min(.38em,.6vh)}
@media(max-height:740px){dialog.preferences:has(.gsLanguage){font-size:min(2.05vh,16px)}}
`; (doc.head||doc.documentElement).append(style)
  doc.addEventListener('click',e=>{
   const code=e.target.closest?.('[data-gs-lang]')?.dataset.gsLang
   if(!['vi','en'].includes(code))return
   en=code==='en'
   try{localStorage.setItem(key,code)}catch{}
   observe(document)
  })
  const observer=new MutationObserver(records=>{
   for(const r of records){
    if(!r.target.isConnected)continue
    if(!en){
     for(const n of r.addedNodes)if(n.nodeType===1){
      if(n.tagName==='IFRAME')walk(n)
      else n.querySelectorAll('iframe').forEach(walk)
     }
     continue
    }
    const el=r.target.nodeType===1?r.target:r.target.parentElement
    if(el?.closest(skip))continue
    if(r.type==='attributes')change(r.target,r.attributeName)
    else if(r.type==='characterData')walk(r.target)
    else for(const n of r.addedNodes)if(n.isConnected)walk(n)
   }
  })
  observers.set(doc,observer)
 }
 const observer=observers.get(doc)
 observer.disconnect()
 doc.documentElement.lang=en?'en':'vi'
 const intro=doc.querySelector('#settings-dialog .audio-note')
 if(intro&&!doc.querySelector('.gsLanguage'))intro.insertAdjacentHTML('beforebegin',controls())
 for(const button of doc.querySelectorAll('[data-gs-lang]'))button.setAttribute('aria-pressed',en===(button.dataset.gsLang==='en'))
 walk(doc.documentElement)
 observer.observe(doc,en?{subtree:true,childList:true,characterData:true,attributeFilter:attrs}:{subtree:true,childList:true})
}
window.gsLocale={controls,text:s=>en&&typeof s==='string'?lookup(s)||s:s}
observe(document)
})()
