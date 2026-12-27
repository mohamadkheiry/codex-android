// The same script is loaded by the WebView and by the desktop renderer.
// Localize only UI strings. Conversation text and protocol fields are never keys.
(() => {
  "use strict";
  const languages = Object.freeze({
    en: "English",
    fa: "فارسی",
    ar: "العربية",
    tr: "Türkçe",
    de: "Deutsch",
    fr: "Français",
  });
  const locales = {
    en: {
      dir: "ltr",
      messages: {},
    },
    fa: {
      dir: "rtl",
      messages: {
        "Close and disconnect": "بستن و قطع اتصال",
        "Cancel": "انصراف",
        "Close": "بستن",
        "Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.":
          "با تأیید شما، دستگاه دیگر تا ۱۲ پیام اخیر این گفت‌وگو را می‌بیند. هر درخواست تازه را همین‌جا تأیید می‌کنید.",
        "Link a device": "اتصال دستگاه",
        "Host connection": "روش اتصال به میزبان",
        "Local network": "شبکهٔ محلی",
        "Internet": "اینترنت",
        "No local address found. Choose Internet or reconnect to Wi-Fi.":
          "نشانی محلی پیدا نشد. «اینترنت» را انتخاب کنید یا دوباره به وای‌فای وصل شوید.",
        "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted.":
          "اگر شبکه‌ها متفاوت‌اند، میزبان باید برای تأیید هر درخواست آنلاین بماند. سرور واسط نشانی‌های آی‌پی و زمان اتصال را می‌بیند. پیام‌ها رمزگذاری می‌شوند.",
        "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted.":
          "کد میزبان را اسکن کنید. میزبان باید برای تأیید هر درخواست آنلاین بماند. در اتصال اینترنتی، سرور واسط نشانی‌های آی‌پی و زمان اتصال را می‌بیند. پیام‌ها رمزگذاری می‌شوند.",
        "Internet links are unavailable in this version. Use a local code.":
          "این نسخه از اتصال اینترنتی پشتیبانی نمی‌کند. از کد شبکهٔ محلی استفاده کنید.",
        "Couldn’t link the devices. Check your Internet connection and try again.":
          "دستگاه‌ها به هم وصل نشدند. اتصال اینترنت را بررسی و دوباره تلاش کنید.",
        "Keep both devices online.": "هر دو دستگاه باید به اینترنت متصل بمانند.",
        "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.":
          "هر دو دستگاه را به یک شبکهٔ وای‌فای مطمئن وصل کنید. برنامه روی میزبان باید باز بماند. فقط همین گفت‌وگو به اشتراک گذاشته می‌شود و اطلاعات ورود روی میزبان می‌ماند.",
        "Log in on another device": "ورود در دستگاه دیگر",
        "Sign in first to host a chat on this device.":
          "برای میزبانی گفت‌وگو ابتدا در این دستگاه وارد حساب شوید.",
        "New chat": "گفت‌وگوی جدید",
        "Host address": "نشانی میزبان",
        "No Wi-Fi address found. Check your connection and reopen this dialog.":
          "نشانی وای‌فای پیدا نشد. اتصال را بررسی کنید و این پنجره را دوباره باز کنید.",
        "Join from this device": "اتصال به میزبان از این دستگاه",
        "Scan QR code": "اسکن کد QR",
        "Open QR image": "انتخاب تصویر کد QR",
        "Couldn’t read this code. Scan a new code or choose a QR image.":
          "خواندن کد ممکن نشد. کد جدیدی را اسکن کنید یا تصویر آن را انتخاب کنید.",
        "Couldn’t link the devices. Check Wi-Fi and try again.":
          "دستگاه‌ها به هم وصل نشدند. وای‌فای را بررسی و دوباره تلاش کنید.",
        "Link closed": "اتصال قطع شد",
        "The devices are no longer connected.": "ارتباط دو دستگاه قطع شده است.",
        "Link again": "اتصال دوباره",
        "This code expired. Create a new code to try again.":
          "کد منقضی شده است. کد تازه بسازید.",
        "Expires in {time}": "زمان باقی‌مانده تا انقضا \u2066{time}\u2069",
        "Scan on the other device": "با دستگاه دیگر اسکن کنید",
        "Device link QR code": "کد QR اتصال دستگاه",
        "Couldn’t display the code. Try linking again.":
          "نمایش کد ممکن نشد. دوباره وصل شوید.",
        "Compare the codes": "کدها را مقایسه کنید",
        "Check that the same six digits appear on both devices.":
          "بررسی کنید که عدد شش‌رقمی روی هر دو دستگاه یکسان باشد.",
        "Codes match · Allow": "کدها یکسان‌اند، اتصال مجاز است",
        "Waiting for the host to confirm the code.":
          "در انتظار تأیید کد روی میزبان…",
        "Linked chat": "گفت‌وگوی مشترک",
        "Shared conversation": "گفت‌وگوی مشترک",
        "The host approves each prompt.": "هر پیام باید روی میزبان تأیید شود.",
        "Suggest a prompt": "درخواست خود را بنویسید",
        "Send for approval": "ارسال برای تأیید",
        "Waiting for host approval…": "در انتظار تأیید میزبان…",
        "Prompt not sent. Check the connection and try again.":
          "پیام ارسال نشد. اتصال را بررسی و دوباره تلاش کنید.",
        "Waiting for Codex…": "در انتظار پاسخ کدکس…",
        "Connecting…": "در حال اتصال…",
        "Keep both devices on the same trusted Wi-Fi.":
          "هر دو دستگاه را به یک شبکهٔ وای‌فای مطمئن وصل کنید.",
        "The confirmation code is unavailable.": "کد تأیید موجود نیست.",
        "Choose a QR image": "تصویر QR را انتخاب کنید",
        "Only scan a code you just created in Codex Studio on a device you control.":
          "فقط کدی را اسکن کنید که خودتان همین حالا در Codex Studio روی دستگاه خود ساخته‌اید.",
        "Scan cancelled.": "اسکن لغو شد.",
        "Not a Studio pairing code. Create a fresh QR in Codex Studio.":
          "این کد برای اتصال به Studio معتبر نیست. در Codex Studio کدی تازه بسازید.",
        "Unable to scan. Choose a QR image instead.":
          "اسکن انجام نشد. تصویر کد QR را انتخاب کنید.",
        "Camera unavailable. Allow camera access or choose a QR image.":
          "دوربین در دسترس نیست. اجازهٔ دسترسی بدهید یا تصویر کد QR را انتخاب کنید.",
        "Choose an image smaller than 12 MB.":
          "تصویری کوچک‌تر از ۱۲ مگابایت انتخاب کنید.",
        "No QR found. Choose a clear, uncropped image.":
          "کد پیدا نشد. تصویر واضح و کامل QR را انتخاب کنید.",
        "Choose a valid QR image.": "تصویر معتبری از کد QR انتخاب کنید.",
        "Select image": "انتخاب تصویر",
        "Decline": "رد کردن",
        "Send message": "ارسال پیام",
        "Message from linked device": "پیام از دستگاه متصل",
        "Send this prompt to the current chat? It uses your account, model and current project permissions.":
          "این پیام به گفت‌وگوی کنونی ارسال شود؟ درخواست با حساب، مدل و مجوزهای فعلی پروژهٔ شما اجرا می‌شود.",
        "The host is busy or has a draft. Try again later.":
          "میزبان مشغول است یا پیش‌نویس دارد. کمی بعد دوباره تلاش کنید.",
        "The host declined this message.": "میزبان این پیام را رد کرد.",
        "The host could not send this message.":
          "میزبان نتوانست این پیام را بفرستد.",
        "Device link ended. Pair again to reconnect.":
          "اتصال پایان یافت. برای اتصال دوباره، کد جدیدی بسازید.",
        "The host could not complete this request. Check the host.":
          "درخواست کامل نشد. دستگاه میزبان را بررسی کنید.",
        "Ready": "آماده",
        "Pairing expired.": "زمان اتصال به پایان رسید.",
        "Choose a local Wi-Fi or Ethernet address.":
          "نشانی شبکهٔ محلی وای‌فای یا اترنت را انتخاب کنید.",
        "Could not accept the pairing request.":
          "پذیرش درخواست اتصال ممکن نشد.",
        "Use a fresh pairing code from another device on the local network.":
          "از کد تازه‌ای استفاده کنید که در دستگاه دیگر روی همین شبکه ساخته شده است.",
        "Could not connect to the host.": "اتصال به میزبان ممکن نشد.",
        "Host certificate does not match the pairing code.":
          "گواهی میزبان با کد اتصال مطابقت ندارد.",
        "Pairing connection failed.": "اتصال دستگاه‌ها ناموفق بود.",
        "Invalid pairing message.": "پیام اتصال نامعتبر است.",
        "Pairing message too large or connection unavailable.":
          "پیام بیش از حد بزرگ است یا اتصال برقرار نیست.",
        "Pairing request rejected.": "درخواست اتصال رد شد.",
        "Pairing code not confirmed.": "کد اتصال تأیید نشد.",
        "Connect first and send at most 160 KiB of text.":
          "ابتدا وصل شوید و حداکثر ۱۶۰ کیبی‌بایت متن بفرستید.",
        "Unknown pairing action.": "عملیات اتصال ناشناخته است.",
        "Could not start pairing on this network.":
          "شروع اتصال روی این شبکه ممکن نشد.",
        "Pairing request rejected. Reconnect and try again.":
          "درخواست اتصال رد شد. دوباره وصل شوید.",
        "Cannot host here. Select a local Wi-Fi address and retry.":
          "میزبانی در این نشانی ممکن نیست. نشانی شبکهٔ وای‌فای محلی را انتخاب کنید.",
        "Invalid pairing code. Scan a new code from another device on your network.":
          "کد اتصال نامعتبر است. کد جدید را در دستگاه دیگر روی همین شبکه اسکن کنید.",
        "Pairing expired. Scan a new code to reconnect.":
          "زمان اتصال تمام شد. برای اتصال دوباره کد جدیدی اسکن کنید.",
        "The other device did not respond.": "دستگاه دیگر پاسخ نداد.",
        "Connection closed. Check both devices and pair again.":
          "ارتباط قطع شد. هر دو دستگاه را بررسی کنید و دوباره وصل شوید.",
        "Cannot send to the other device. Pair again.":
          "ارسال به دستگاه دیگر ممکن نشد. دوباره وصل شوید.",
        "Could not connect to this device.": "اتصال به این دستگاه ممکن نشد.",
        "The selected host does not match the pairing code.":
          "میزبان انتخابی با کد اتصال مطابقت ندارد.",
      },
    },
    ar: {
      dir: "rtl",
      messages: {
        "Close and disconnect": "إغلاق وقطع الاتصال",
        "Cancel": "إلغاء",
        "Close": "إغلاق",
        "Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.":
          "بعد موافقتك، يمكن للجهاز الآخر رؤية آخر 12 رسالة ظاهرة في هذه المحادثة. ستوافق هنا على كل طلب جديد.",
        "Link a device": "ربط جهاز",
        "Host connection": "طريقة الاتصال بالمضيف",
        "Local network": "الشبكة المحلية",
        "Internet": "الإنترنت",
        "No local address found. Choose Internet or reconnect to Wi-Fi.":
          "لم يُعثر على عنوان محلي. اختر «الإنترنت» أو أعد الاتصال بشبكة Wi-Fi.",
        "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted.":
          "إذا اختلفت الشبكتان، أبقِ المضيف متصلًا للموافقة على كل طلب. يرى الخادم الوسيط عناوين IP وأوقات الاتصال. تبقى الرسائل مشفّرة.",
        "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted.":
          "امسح رمز المضيف وأبقِه متصلًا للموافقة على كل طلب. عند الربط عبر الإنترنت، يرى الخادم الوسيط عناوين IP وأوقات الاتصال. تبقى الرسائل مشفّرة.",
        "Internet links are unavailable in this version. Use a local code.":
          "هذا الإصدار لا يدعم الربط عبر الإنترنت. استخدم رمز الشبكة المحلية.",
        "Couldn’t link the devices. Check your Internet connection and try again.":
          "تعذّر ربط الجهازين. تحقّق من اتصالك بالإنترنت وحاول مجددًا.",
        "Keep both devices online.": "أبقِ الجهازين متصلين بالإنترنت.",
        "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.":
          "وصّل الجهازين بشبكة واي فاي موثوقة واحدة. أبقِ التطبيق مفتوحًا على المضيف. تتم مشاركة هذه المحادثة فقط، وتبقى بيانات تسجيل الدخول على المضيف.",
        "Log in on another device": "تسجيل الدخول على جهاز آخر",
        "Sign in first to host a chat on this device.":
          "سجّل الدخول أولًا لاستضافة محادثة على هذا الجهاز.",
        "New chat": "محادثة جديدة",
        "Host address": "عنوان المضيف",
        "No Wi-Fi address found. Check your connection and reopen this dialog.":
          "لم يُعثر على عنوان واي فاي. تحقق من اتصالك وأعد فتح هذه النافذة.",
        "Join from this device": "الانضمام من هذا الجهاز",
        "Scan QR code": "مسح رمز QR",
        "Open QR image": "فتح صورة رمز QR",
        "Couldn’t read this code. Scan a new code or choose a QR image.":
          "تعذّرت قراءة الرمز. امسح رمزًا جديدًا أو اختر صورة للرمز.",
        "Couldn’t link the devices. Check Wi-Fi and try again.":
          "تعذّر ربط الجهازين. تحقق من شبكة الواي فاي وحاول مجددًا.",
        "Link closed": "انتهى الاتصال",
        "The devices are no longer connected.": "لم يعد الجهازان متصلين.",
        "Link again": "إعادة الربط",
        "This code expired. Create a new code to try again.":
          "انتهت صلاحية الرمز. أنشئ رمزًا جديدًا للمحاولة مجددًا.",
        "Expires in {time}": "تنتهي الصلاحية بعد \u2066{time}\u2069",
        "Scan on the other device": "امسح الرمز بالجهاز الآخر",
        "Device link QR code": "رمز QR لربط الجهاز",
        "Couldn’t display the code. Try linking again.":
          "تعذّر عرض الرمز. حاول الربط مجددًا.",
        "Compare the codes": "قارن الرمزين",
        "Check that the same six digits appear on both devices.":
          "تأكد من ظهور الأرقام الستة نفسها على الجهازين.",
        "Codes match · Allow": "الرمزان متطابقان، سماح",
        "Waiting for the host to confirm the code.":
          "بانتظار تأكيد الرمز على المضيف.",
        "Linked chat": "محادثة مرتبطة",
        "Shared conversation": "محادثة مشتركة",
        "The host approves each prompt.": "يتطلب كل طلب موافقة المضيف.",
        "Suggest a prompt": "اكتب طلبًا",
        "Send for approval": "إرسال للموافقة",
        "Waiting for host approval…": "بانتظار موافقة المضيف…",
        "Prompt not sent. Check the connection and try again.":
          "لم يُرسل الطلب. تحقق من الاتصال وحاول مجددًا.",
        "Waiting for Codex…": "بانتظار رد Codex…",
        "Connecting…": "جارٍ الاتصال…",
        "Keep both devices on the same trusted Wi-Fi.":
          "أبقِ الجهازين على شبكة واي فاي موثوقة واحدة.",
        "The confirmation code is unavailable.": "رمز التأكيد غير متاح.",
        "Choose a QR image": "اختر صورة رمز QR",
        "Only scan a code you just created in Codex Studio on a device you control.":
          "امسح فقط رمزًا أنشأته للتو في Codex Studio على جهاز تتحكم فيه.",
        "Scan cancelled.": "تم إلغاء المسح.",
        "Not a Studio pairing code. Create a fresh QR in Codex Studio.":
          "هذا الرمز غير صالح للربط. أنشئ رمز QR جديدًا في Codex Studio.",
        "Unable to scan. Choose a QR image instead.":
          "تعذّر المسح. اختر صورة الرمز.",
        "Camera unavailable. Allow camera access or choose a QR image.":
          "الكاميرا غير متاحة. اسمح باستخدامها أو اختر صورة الرمز.",
        "Choose an image smaller than 12 MB.":
          "اختر صورة يقل حجمها عن 12 ميغابايت.",
        "No QR found. Choose a clear, uncropped image.":
          "لم يُعثر على رمز QR. اختر صورة واضحة وكاملة.",
        "Choose a valid QR image.": "اختر صورة صالحة لرمز QR.",
        "Select image": "اختيار صورة",
        "Decline": "رفض",
        "Send message": "إرسال الرسالة",
        "Message from linked device": "رسالة من جهاز مرتبط",
        "Send this prompt to the current chat? It uses your account, model and current project permissions.":
          "هل تريد إرسال الطلب إلى المحادثة الحالية؟ سيستخدم حسابك والنموذج وأذونات المشروع الحالية.",
        "The host is busy or has a draft. Try again later.":
          "المضيف مشغول أو لديه مسودة. حاول لاحقًا.",
        "The host declined this message.": "رفض المضيف هذه الرسالة.",
        "The host could not send this message.":
          "تعذّر على المضيف إرسال الرسالة.",
        "Device link ended. Pair again to reconnect.":
          "انتهى اتصال الجهاز. أعد الربط للاتصال مجددًا.",
        "The host could not complete this request. Check the host.":
          "تعذّر على المضيف إكمال الطلب. تحقق من الجهاز المضيف.",
        "Ready": "جاهز",
        "Pairing expired.": "انتهت مهلة الربط.",
        "Choose a local Wi-Fi or Ethernet address.":
          "اختر عنوان شبكة واي فاي محلية أو إيثرنت.",
        "Could not accept the pairing request.": "تعذّر قبول طلب الربط.",
        "Use a fresh pairing code from another device on the local network.":
          "استخدم رمز ربط جديدًا من جهاز آخر على الشبكة المحلية.",
        "Could not connect to the host.": "تعذّر الاتصال بالمضيف.",
        "Host certificate does not match the pairing code.":
          "شهادة المضيف لا تطابق رمز الربط.",
        "Pairing connection failed.": "فشل اتصال الربط.",
        "Invalid pairing message.": "رسالة ربط غير صالحة.",
        "Pairing message too large or connection unavailable.":
          "رسالة الربط كبيرة جدًا أو الاتصال غير متاح.",
        "Pairing request rejected.": "رُفض طلب الربط.",
        "Pairing code not confirmed.": "لم يُؤكَّد رمز الربط.",
        "Connect first and send at most 160 KiB of text.":
          "اتصل أولًا وأرسل نصًا لا يتجاوز حجمه 160 كيبيبايت.",
        "Unknown pairing action.": "إجراء ربط غير معروف.",
        "Could not start pairing on this network.":
          "تعذّر بدء الربط على هذه الشبكة.",
        "Pairing request rejected. Reconnect and try again.":
          "رُفض طلب الربط. أعد الاتصال وحاول مجددًا.",
        "Cannot host here. Select a local Wi-Fi address and retry.":
          "تعذّرت الاستضافة هنا. اختر عنوان واي فاي محليًا وحاول مجددًا.",
        "Invalid pairing code. Scan a new code from another device on your network.":
          "رمز الربط غير صالح. امسح رمزًا جديدًا من جهاز آخر على شبكتك.",
        "Pairing expired. Scan a new code to reconnect.":
          "انتهت مهلة الربط. امسح رمزًا جديدًا لإعادة الاتصال.",
        "The other device did not respond.": "لم يستجب الجهاز الآخر.",
        "Connection closed. Check both devices and pair again.":
          "انقطع الاتصال. تحقق من الجهازين وأعد الربط.",
        "Cannot send to the other device. Pair again.":
          "تعذّر الإرسال إلى الجهاز الآخر. أعد الربط.",
        "Could not connect to this device.": "تعذّر الاتصال بهذا الجهاز.",
        "The selected host does not match the pairing code.":
          "المضيف المحدد لا يطابق رمز الربط.",
      },
    },
    tr: {
      dir: "ltr",
      messages: {
        "Close and disconnect": "Kapat ve bağlantıyı kes",
        "Cancel": "İptal",
        "Close": "Kapat",
        "Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.":
          "Onayınızdan sonra diğer cihaz bu sohbette görünen son 12 mesajı görebilir. Her yeni isteği burada onaylarsınız.",
        "Link a device": "Cihaz bağla",
        "Host connection": "Ana cihaz bağlantısı",
        "Local network": "Yerel ağ",
        "Internet": "İnternet",
        "No local address found. Choose Internet or reconnect to Wi-Fi.":
          "Yerel adres bulunamadı. İnternet’i seçin veya Wi-Fi ağına yeniden bağlanın.",
        "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted.":
          "Farklı ağlarda her isteği onaylamak için ana cihazı çevrimiçi tutun. Aracı sunucu IP adreslerini ve bağlantı zamanlarını görür. Mesajlar şifreli kalır.",
        "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted.":
          "Ana cihazdaki kodu tarayın. Her isteği onaylamak için bu cihazı çevrimiçi tutun. İnternet üzerinden bağlandığınızda aracı sunucu IP adreslerini ve bağlantı zamanlarını görür. Mesajlar şifreli kalır.",
        "Internet links are unavailable in this version. Use a local code.":
          "Bu sürüm İnternet bağlantısını desteklemiyor. Yerel ağ kodu kullanın.",
        "Couldn’t link the devices. Check your Internet connection and try again.":
          "Cihazlar bağlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.",
        "Keep both devices online.": "Her iki cihazı da çevrimiçi tutun.",
        "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.":
          "İki cihazı da aynı güvenilir Wi-Fi ağına bağlayın. Ana cihazda uygulamayı açık tutun. Yalnızca bu sohbet paylaşılır. Oturumunuz ana cihazda kalır.",
        "Log in on another device": "Başka bir cihazda oturum aç",
        "Sign in first to host a chat on this device.":
          "Bu cihazda sohbet paylaşmak için önce oturum açın.",
        "New chat": "Yeni sohbet",
        "Host address": "Ana cihaz adresi",
        "No Wi-Fi address found. Check your connection and reopen this dialog.":
          "Wi-Fi adresi bulunamadı. Bağlantınızı kontrol edip bu pencereyi yeniden açın.",
        "Join from this device": "Bu cihazdan katıl",
        "Scan QR code": "QR kodunu tara",
        "Open QR image": "QR kodu resmini aç",
        "Couldn’t read this code. Scan a new code or choose a QR image.":
          "Kod okunamadı. Yeni bir kod tarayın veya bir QR kodu resmi seçin.",
        "Couldn’t link the devices. Check Wi-Fi and try again.":
          "Cihazlar bağlanamadı. Wi-Fi bağlantısını kontrol edip yeniden deneyin.",
        "Link closed": "Bağlantı kapatıldı",
        "The devices are no longer connected.":
          "Cihazlar arasındaki bağlantı kesildi.",
        "Link again": "Yeniden bağla",
        "This code expired. Create a new code to try again.":
          "Bu kodun süresi doldu. Yeniden denemek için yeni bir kod oluşturun.",
        "Expires in {time}": "Kalan süre {time}",
        "Scan on the other device": "Diğer cihazla tarayın",
        "Device link QR code": "Cihaz bağlantısı için QR kodu",
        "Couldn’t display the code. Try linking again.":
          "Kod gösterilemedi. Yeniden bağlamayı deneyin.",
        "Compare the codes": "Kodları karşılaştırın",
        "Check that the same six digits appear on both devices.":
          "Her iki cihazda aynı altı rakamın göründüğünden emin olun.",
        "Codes match · Allow": "Kodlar eşleşiyor, izin ver",
        "Waiting for the host to confirm the code.":
          "Ana cihazın kodu onaylaması bekleniyor.",
        "Linked chat": "Bağlı sohbet",
        "Shared conversation": "Paylaşılan sohbet",
        "The host approves each prompt.": "Her istek ana cihazda onaylanır.",
        "Suggest a prompt": "Bir istek yazın",
        "Send for approval": "Onaya gönder",
        "Waiting for host approval…": "Ana cihazın onayı bekleniyor…",
        "Prompt not sent. Check the connection and try again.":
          "İstek gönderilmedi. Bağlantıyı kontrol edip yeniden deneyin.",
        "Waiting for Codex…": "Codex bekleniyor…",
        "Connecting…": "Bağlanıyor…",
        "Keep both devices on the same trusted Wi-Fi.":
          "İki cihazı da aynı güvenilir Wi-Fi ağına bağlı tutun.",
        "The confirmation code is unavailable.": "Onay kodu kullanılamıyor.",
        "Choose a QR image": "QR kodu resmi seçin",
        "Only scan a code you just created in Codex Studio on a device you control.":
          "Yalnızca kendi kontrolünüzdeki bir cihazda Codex Studio ile az önce oluşturduğunuz bir kodu tarayın.",
        "Scan cancelled.": "Tarama iptal edildi.",
        "Not a Studio pairing code. Create a fresh QR in Codex Studio.":
          "Bu bir Studio eşleştirme kodu değil. Codex Studio ile yeni bir QR kodu oluşturun.",
        "Unable to scan. Choose a QR image instead.":
          "Tarama yapılamadı. Bir QR kodu resmi seçin.",
        "Camera unavailable. Allow camera access or choose a QR image.":
          "Kamera kullanılamıyor. Kamera erişimine izin verin veya QR kodu resmi seçin.",
        "Choose an image smaller than 12 MB.":
          "12 MB'tan küçük bir resim seçin.",
        "No QR found. Choose a clear, uncropped image.":
          "QR kodu bulunamadı. Net ve kırpılmamış bir resim seçin.",
        "Choose a valid QR image.": "Geçerli bir QR kodu resmi seçin.",
        "Select image": "Resim seç",
        "Decline": "Reddet",
        "Send message": "Mesajı gönder",
        "Message from linked device": "Bağlı cihazdan gelen mesaj",
        "Send this prompt to the current chat? It uses your account, model and current project permissions.":
          "Bu istek mevcut sohbete gönderilsin mi? Hesabınız, modeliniz ve geçerli proje izinleri kullanılacak.",
        "The host is busy or has a draft. Try again later.":
          "Ana cihaz meşgul veya kaydedilmemiş bir taslak var. Daha sonra tekrar deneyin.",
        "The host declined this message.": "Ana cihaz bu mesajı reddetti.",
        "The host could not send this message.":
          "Ana cihaz bu mesajı gönderemedi.",
        "Device link ended. Pair again to reconnect.":
          "Cihaz bağlantısı sona erdi. Yeniden bağlanmak için cihazları eşleştirin.",
        "The host could not complete this request. Check the host.":
          "Ana cihaz bu isteği tamamlayamadı. Ana cihazı kontrol edin.",
        "Ready": "Hazır",
        "Pairing expired.": "Eşleştirme süresi doldu.",
        "Choose a local Wi-Fi or Ethernet address.":
          "Yerel bir Wi-Fi veya Ethernet adresi seçin.",
        "Could not accept the pairing request.":
          "Eşleştirme isteği kabul edilemedi.",
        "Use a fresh pairing code from another device on the local network.":
          "Yerel ağdaki başka bir cihazdan yeni bir eşleştirme kodu alın.",
        "Could not connect to the host.": "Ana cihaza bağlanılamadı.",
        "Host certificate does not match the pairing code.":
          "Ana cihazın sertifikası eşleştirme koduyla uyuşmuyor.",
        "Pairing connection failed.": "Eşleştirme bağlantısı kurulamadı.",
        "Invalid pairing message.": "Geçersiz eşleştirme mesajı.",
        "Pairing message too large or connection unavailable.":
          "Eşleştirme mesajı çok büyük veya bağlantı kullanılamıyor.",
        "Pairing request rejected.": "Eşleştirme isteği reddedildi.",
        "Pairing code not confirmed.": "Eşleştirme kodu onaylanmadı.",
        "Connect first and send at most 160 KiB of text.":
          "Önce bağlantı kurun ve en fazla 160 KiB metin gönderin.",
        "Unknown pairing action.": "Bilinmeyen eşleştirme işlemi.",
        "Could not start pairing on this network.":
          "Bu ağda eşleştirme başlatılamadı.",
        "Pairing request rejected. Reconnect and try again.":
          "Eşleştirme isteği reddedildi. Yeniden bağlanıp tekrar deneyin.",
        "Cannot host here. Select a local Wi-Fi address and retry.":
          "Bu adreste sohbet paylaşılamıyor. Yerel bir Wi-Fi adresi seçip tekrar deneyin.",
        "Invalid pairing code. Scan a new code from another device on your network.":
          "Geçersiz eşleştirme kodu. Ağınızdaki başka bir cihazdan yeni bir kod tarayın.",
        "Pairing expired. Scan a new code to reconnect.":
          "Eşleştirme süresi doldu. Yeniden bağlanmak için yeni bir kod tarayın.",
        "The other device did not respond.": "Diğer cihaz yanıt vermedi.",
        "Connection closed. Check both devices and pair again.":
          "Bağlantı kapatıldı. Her iki cihazı kontrol edip yeniden eşleştirin.",
        "Cannot send to the other device. Pair again.":
          "Diğer cihaza gönderilemedi. Yeniden eşleştirin.",
        "Could not connect to this device.": "Bu cihaza bağlanılamadı.",
        "The selected host does not match the pairing code.":
          "Seçilen ana cihaz eşleştirme koduyla uyuşmuyor.",
      },
    },
    de: {
      dir: "ltr",
      messages: {
        "Close and disconnect": "Schließen und trennen",
        "Cancel": "Abbrechen",
        "Close": "Schließen",
        "Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.":
          "Nach deiner Bestätigung sind die letzten 12 sichtbaren Nachrichten dieses Chats auf dem anderen Gerät zu sehen. Jede neue Anfrage gibst du hier frei.",
        "Link a device": "Gerät verbinden",
        "Host connection": "Verbindung zum Host",
        "Local network": "Lokales Netz",
        "Internet": "Internet",
        "No local address found. Choose Internet or reconnect to Wi-Fi.":
          "Keine lokale Adresse gefunden. Wähle Internet oder verbinde dich erneut mit dem WLAN.",
        "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted.":
          "Bei getrennten Netzen muss der Host online bleiben, um jede Anfrage zu bestätigen. Der Vermittlungsserver sieht IP-Adressen und Verbindungszeiten. Nachrichten bleiben verschlüsselt.",
        "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted.":
          "Scanne den Code des Hosts. Er muss online bleiben, um jede Anfrage zu bestätigen. Bei Internetverbindungen sieht der Vermittlungsserver IP-Adressen und Verbindungszeiten. Nachrichten bleiben verschlüsselt.",
        "Internet links are unavailable in this version. Use a local code.":
          "Diese Version unterstützt keine Kopplung über das Internet. Verwende einen lokalen Code.",
        "Couldn’t link the devices. Check your Internet connection and try again.":
          "Geräte konnten nicht verbunden werden. Prüfe deine Internetverbindung und versuche es erneut.",
        "Keep both devices online.": "Lass beide Geräte online.",
        "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.":
          "Verbinde beide Geräte mit demselben vertrauenswürdigen WLAN. Lass die App auf dem Host geöffnet. Nur dieser Chat wird geteilt. Deine Anmeldung bleibt auf dem Host.",
        "Log in on another device": "Auf anderem Gerät anmelden",
        "Sign in first to host a chat on this device.":
          "Melde dich zuerst an, um von diesem Gerät aus einen Chat zu teilen.",
        "New chat": "Neuer Chat",
        "Host address": "Host-Adresse",
        "No Wi-Fi address found. Check your connection and reopen this dialog.":
          "Keine WLAN-Adresse gefunden. Prüfe die Verbindung und öffne dieses Fenster erneut.",
        "Join from this device": "Mit diesem Gerät beitreten",
        "Scan QR code": "QR-Code scannen",
        "Open QR image": "QR-Code als Bild öffnen",
        "Couldn’t read this code. Scan a new code or choose a QR image.":
          "Der Code ließ sich nicht lesen. Scanne einen neuen Code oder wähle ein Bild mit QR-Code aus.",
        "Couldn’t link the devices. Check Wi-Fi and try again.":
          "Verbindung fehlgeschlagen. Prüfe das WLAN und versuche es erneut.",
        "Link closed": "Verbindung beendet",
        "The devices are no longer connected.":
          "Die Geräte sind nicht mehr verbunden.",
        "Link again": "Erneut verbinden",
        "This code expired. Create a new code to try again.":
          "Dieser Code ist abgelaufen. Erstelle einen neuen Code.",
        "Expires in {time}": "Gültig für {time}",
        "Scan on the other device": "Mit dem anderen Gerät scannen",
        "Device link QR code": "QR-Code zur Geräteverbindung",
        "Couldn’t display the code. Try linking again.":
          "Der Code konnte nicht angezeigt werden. Versuche erneut, die Geräte zu verbinden.",
        "Compare the codes": "Codes vergleichen",
        "Check that the same six digits appear on both devices.":
          "Prüfe, ob auf beiden Geräten dieselben sechs Ziffern stehen.",
        "Codes match · Allow": "Codes stimmen überein · Zulassen",
        "Waiting for the host to confirm the code.":
          "Warte auf die Bestätigung des Codes auf dem Host.",
        "Linked chat": "Verbundener Chat",
        "Shared conversation": "Geteilter Chat",
        "The host approves each prompt.":
          "Jede Anfrage muss auf dem Host bestätigt werden.",
        "Suggest a prompt": "Anfrage eingeben",
        "Send for approval": "Zur Freigabe senden",
        "Waiting for host approval…": "Warte auf Freigabe durch den Host…",
        "Prompt not sent. Check the connection and try again.":
          "Anfrage nicht gesendet. Prüfe die Verbindung und versuche es erneut.",
        "Waiting for Codex…": "Warte auf Codex…",
        "Connecting…": "Verbindung wird hergestellt…",
        "Keep both devices on the same trusted Wi-Fi.":
          "Lass beide Geräte mit demselben vertrauenswürdigen WLAN verbunden.",
        "The confirmation code is unavailable.":
          "Der Bestätigungscode ist nicht verfügbar.",
        "Choose a QR image": "Bild mit QR-Code auswählen",
        "Only scan a code you just created in Codex Studio on a device you control.":
          "Scanne nur einen Code, den du gerade in Codex Studio auf einem eigenen Gerät erstellt hast.",
        "Scan cancelled.": "Scan abgebrochen.",
        "Not a Studio pairing code. Create a fresh QR in Codex Studio.":
          "Das ist kein Kopplungscode für Studio. Erstelle in Codex Studio einen neuen QR-Code.",
        "Unable to scan. Choose a QR image instead.":
          "Scannen fehlgeschlagen. Wähle ein Bild mit QR-Code aus.",
        "Camera unavailable. Allow camera access or choose a QR image.":
          "Kamera nicht verfügbar. Erlaube den Kamerazugriff oder wähle ein Bild mit QR-Code aus.",
        "Choose an image smaller than 12 MB.":
          "Wähle ein Bild mit weniger als 12 MB aus.",
        "No QR found. Choose a clear, uncropped image.":
          "Kein QR-Code gefunden. Wähle ein scharfes, vollständiges Bild aus.",
        "Choose a valid QR image.": "Wähle ein gültiges Bild mit QR-Code aus.",
        "Select image": "Bild auswählen",
        "Decline": "Ablehnen",
        "Send message": "Nachricht senden",
        "Message from linked device": "Nachricht vom verbundenen Gerät",
        "Send this prompt to the current chat? It uses your account, model and current project permissions.":
          "Diese Anfrage an den aktuellen Chat senden? Sie verwendet dein Konto, dein Modell und die geltenden Projektberechtigungen.",
        "The host is busy or has a draft. Try again later.":
          "Der Host ist beschäftigt oder hat einen Entwurf. Versuche es später erneut.",
        "The host declined this message.":
          "Der Host hat diese Nachricht abgelehnt.",
        "The host could not send this message.":
          "Der Host konnte diese Nachricht nicht senden.",
        "Device link ended. Pair again to reconnect.":
          "Die Verbindung wurde getrennt. Kopple die Geräte erneut.",
        "The host could not complete this request. Check the host.":
          "Der Host konnte die Anfrage nicht abschließen. Prüfe das Host-Gerät.",
        "Ready": "Bereit",
        "Pairing expired.": "Zeit für die Kopplung abgelaufen.",
        "Choose a local Wi-Fi or Ethernet address.":
          "Wähle eine lokale WLAN- oder Ethernet-Adresse aus.",
        "Could not accept the pairing request.":
          "Die Kopplungsanfrage konnte nicht angenommen werden.",
        "Use a fresh pairing code from another device on the local network.":
          "Nutze einen neuen Kopplungscode von einem anderen Gerät im lokalen Netzwerk.",
        "Could not connect to the host.": "Verbindung zum Host fehlgeschlagen.",
        "Host certificate does not match the pairing code.":
          "Das Host-Zertifikat passt nicht zum Kopplungscode.",
        "Pairing connection failed.": "Die Kopplung ist fehlgeschlagen.",
        "Invalid pairing message.": "Ungültige Kopplungsnachricht.",
        "Pairing message too large or connection unavailable.":
          "Die Nachricht ist zu groß oder die Verbindung ist nicht verfügbar.",
        "Pairing request rejected.": "Kopplungsanfrage abgelehnt.",
        "Pairing code not confirmed.": "Kopplungscode nicht bestätigt.",
        "Connect first and send at most 160 KiB of text.":
          "Stelle zuerst eine Verbindung her und sende höchstens 160 KiB Text.",
        "Unknown pairing action.": "Unbekannte Kopplungsaktion.",
        "Could not start pairing on this network.":
          "Die Kopplung konnte in diesem Netzwerk nicht gestartet werden.",
        "Pairing request rejected. Reconnect and try again.":
          "Kopplungsanfrage abgelehnt. Stelle die Verbindung wieder her und versuche es erneut.",
        "Cannot host here. Select a local Wi-Fi address and retry.":
          "Hosting hier nicht möglich. Wähle eine lokale WLAN-Adresse und versuche es erneut.",
        "Invalid pairing code. Scan a new code from another device on your network.":
          "Ungültiger Kopplungscode. Scanne einen neuen Code von einem anderen Gerät in deinem Netzwerk.",
        "Pairing expired. Scan a new code to reconnect.":
          "Kopplungszeit abgelaufen. Scanne zum Verbinden einen neuen Code.",
        "The other device did not respond.":
          "Das andere Gerät hat nicht geantwortet.",
        "Connection closed. Check both devices and pair again.":
          "Verbindung beendet. Prüfe beide Geräte und kopple sie erneut.",
        "Cannot send to the other device. Pair again.":
          "Senden an das andere Gerät fehlgeschlagen. Kopple die Geräte erneut.",
        "Could not connect to this device.":
          "Verbindung mit diesem Gerät fehlgeschlagen.",
        "The selected host does not match the pairing code.":
          "Der ausgewählte Host passt nicht zum Kopplungscode.",
      },
    },
    fr: {
      dir: "ltr",
      messages: {
        "Close and disconnect": "Fermer et déconnecter",
        "Cancel": "Annuler",
        "Close": "Fermer",
        "Once you confirm, the other device can see up to the last 12 visible messages in this chat. You approve each new prompt here.":
          "Après confirmation, l’autre appareil verra les 12 derniers messages visibles de cette conversation. Vous approuverez chaque nouvelle demande ici.",
        "Link a device": "Associer un appareil",
        "Host connection": "Connexion à l’hôte",
        "Local network": "Réseau local",
        "Internet": "Internet",
        "No local address found. Choose Internet or reconnect to Wi-Fi.":
          "Aucune adresse locale trouvée. Choisissez Internet ou reconnectez-vous au Wi-Fi.",
        "For different networks, keep the host online to approve each prompt. The relay sees IP addresses and connection times. Messages stay encrypted.":
          "Sur des réseaux différents, l’hôte doit rester en ligne pour approuver chaque demande. Le relais voit les adresses IP et les heures de connexion. Les messages restent chiffrés.",
        "Scan a code from the host. Keep it online to approve each prompt. For Internet links, the relay sees IP addresses and connection times. Messages stay encrypted.":
          "Scannez le code de l’hôte. Il doit rester en ligne pour approuver chaque demande. Sur Internet, le relais voit les adresses IP et les heures de connexion. Les messages restent chiffrés.",
        "Internet links are unavailable in this version. Use a local code.":
          "Cette version ne permet pas l’association via Internet. Utilisez un code local.",
        "Couldn’t link the devices. Check your Internet connection and try again.":
          "Impossible d’associer les appareils. Vérifiez votre connexion Internet et réessayez.",
        "Keep both devices online.": "Gardez les deux appareils en ligne.",
        "Connect both devices to the same trusted Wi-Fi. Keep the host open. Only this chat is shared. Your login stays on the host.":
          "Connectez les deux appareils au même réseau Wi-Fi de confiance. Gardez l’application ouverte sur l’hôte. Seule cette conversation est partagée. Votre compte reste connecté sur l’hôte.",
        "Log in on another device": "Se connecter sur un autre appareil",
        "Sign in first to host a chat on this device.":
          "Connectez-vous pour héberger une conversation sur cet appareil.",
        "New chat": "Nouvelle conversation",
        "Host address": "Adresse de l’hôte",
        "No Wi-Fi address found. Check your connection and reopen this dialog.":
          "Aucune adresse Wi-Fi trouvée. Vérifiez la connexion et rouvrez cette fenêtre.",
        "Join from this device": "Rejoindre depuis cet appareil",
        "Scan QR code": "Scanner un code QR",
        "Open QR image": "Ouvrir une image du code QR",
        "Couldn’t read this code. Scan a new code or choose a QR image.":
          "Lecture du code impossible. Scannez un nouveau code ou sélectionnez une image du code QR.",
        "Couldn’t link the devices. Check Wi-Fi and try again.":
          "Association impossible. Vérifiez le Wi-Fi et réessayez.",
        "Link closed": "Connexion fermée",
        "The devices are no longer connected.":
          "Les appareils ne sont plus connectés.",
        "Link again": "Associer à nouveau",
        "This code expired. Create a new code to try again.":
          "Ce code a expiré. Créez un nouveau code pour réessayer.",
        "Expires in {time}": "Expire dans {time}",
        "Scan on the other device": "Scanner avec l’autre appareil",
        "Device link QR code": "Code QR pour associer un appareil",
        "Couldn’t display the code. Try linking again.":
          "Affichage du code impossible. Réessayez l’association.",
        "Compare the codes": "Comparer les codes",
        "Check that the same six digits appear on both devices.":
          "Vérifiez que les mêmes six chiffres s’affichent sur les deux appareils.",
        "Codes match · Allow": "Codes identiques · Autoriser",
        "Waiting for the host to confirm the code.":
          "En attente de la confirmation du code par l’hôte.",
        "Linked chat": "Conversation liée",
        "Shared conversation": "Conversation partagée",
        "The host approves each prompt.": "L’hôte approuve chaque demande.",
        "Suggest a prompt": "Proposer une demande",
        "Send for approval": "Envoyer pour approbation",
        "Waiting for host approval…": "En attente de l’approbation de l’hôte…",
        "Prompt not sent. Check the connection and try again.":
          "Demande non envoyée. Vérifiez la connexion et réessayez.",
        "Waiting for Codex…": "En attente de Codex…",
        "Connecting…": "Connexion…",
        "Keep both devices on the same trusted Wi-Fi.":
          "Gardez les deux appareils sur le même réseau Wi-Fi de confiance.",
        "The confirmation code is unavailable.":
          "Le code de confirmation est indisponible.",
        "Choose a QR image": "Choisir une image du code QR",
        "Only scan a code you just created in Codex Studio on a device you control.":
          "Scannez uniquement un code que vous venez de créer dans Codex Studio sur un appareil que vous contrôlez.",
        "Scan cancelled.": "Scan annulé.",
        "Not a Studio pairing code. Create a fresh QR in Codex Studio.":
          "Ce code ne permet pas l’association à Studio. Créez un nouveau code QR dans Codex Studio.",
        "Unable to scan. Choose a QR image instead.":
          "Échec du scan. Choisissez une image du code QR.",
        "Camera unavailable. Allow camera access or choose a QR image.":
          "Caméra indisponible. Autorisez l’accès à la caméra ou choisissez une image du code QR.",
        "Choose an image smaller than 12 MB.":
          "Choisissez une image de moins de 12 Mo.",
        "No QR found. Choose a clear, uncropped image.":
          "Aucun code QR détecté. Choisissez une image nette et complète.",
        "Choose a valid QR image.": "Choisissez une image de code QR valide.",
        "Select image": "Choisir une image",
        "Decline": "Refuser",
        "Send message": "Envoyer le message",
        "Message from linked device": "Message de l’appareil associé",
        "Send this prompt to the current chat? It uses your account, model and current project permissions.":
          "Envoyer cette demande à la conversation actuelle ? Votre compte, votre modèle et les autorisations du projet actuel seront utilisés.",
        "The host is busy or has a draft. Try again later.":
          "L’hôte est occupé ou a un brouillon en cours. Réessayez plus tard.",
        "The host declined this message.": "L’hôte a refusé ce message.",
        "The host could not send this message.":
          "L’hôte n’a pas pu envoyer ce message.",
        "Device link ended. Pair again to reconnect.":
          "La connexion est terminée. Associez de nouveau les appareils.",
        "The host could not complete this request. Check the host.":
          "L’hôte n’a pas pu terminer cette demande. Vérifiez l’appareil hôte.",
        "Ready": "Prêt",
        "Pairing expired.": "Le délai d’association a expiré.",
        "Choose a local Wi-Fi or Ethernet address.":
          "Choisissez une adresse locale Wi-Fi ou Ethernet.",
        "Could not accept the pairing request.":
          "Impossible d’accepter la demande d’association.",
        "Use a fresh pairing code from another device on the local network.":
          "Utilisez un nouveau code d’association provenant d’un autre appareil du réseau local.",
        "Could not connect to the host.": "Connexion à l’hôte impossible.",
        "Host certificate does not match the pairing code.":
          "Le certificat de l’hôte ne correspond pas au code d’association.",
        "Pairing connection failed.":
          "Échec de la connexion pour l’association.",
        "Invalid pairing message.": "Message d’association non valide.",
        "Pairing message too large or connection unavailable.":
          "Message trop volumineux ou connexion indisponible.",
        "Pairing request rejected.": "Demande d’association refusée.",
        "Pairing code not confirmed.": "Code d’association non confirmé.",
        "Connect first and send at most 160 KiB of text.":
          "Connectez-vous d’abord et envoyez au maximum 160 Kio de texte.",
        "Unknown pairing action.": "Action d’association inconnue.",
        "Could not start pairing on this network.":
          "Impossible de lancer l’association sur ce réseau.",
        "Pairing request rejected. Reconnect and try again.":
          "Demande d’association refusée. Reconnectez-vous et réessayez.",
        "Cannot host here. Select a local Wi-Fi address and retry.":
          "Hébergement impossible ici. Choisissez une adresse Wi-Fi locale et réessayez.",
        "Invalid pairing code. Scan a new code from another device on your network.":
          "Code d’association incorrect. Scannez un nouveau code depuis un autre appareil de votre réseau.",
        "Pairing expired. Scan a new code to reconnect.":
          "Le délai d’association a expiré. Scannez un nouveau code pour vous reconnecter.",
        "The other device did not respond.":
          "L’autre appareil n’a pas répondu.",
        "Connection closed. Check both devices and pair again.":
          "Connexion fermée. Vérifiez les deux appareils et associez-les à nouveau.",
        "Cannot send to the other device. Pair again.":
          "Envoi impossible vers l’autre appareil. Relancez l’association.",
        "Could not connect to this device.":
          "Connexion à cet appareil impossible.",
        "The selected host does not match the pairing code.":
          "L’hôte sélectionné ne correspond pas au code d’association.",
      },
    },
  };
  let language = "en";
  function set(code) {
    language = Object.hasOwn(locales, code) ? code : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = locales[language].dir;
  }
  function t(key, vars) {
    const table = locales[language].messages;
    const template = Object.hasOwn(table, key) ? table[key] : key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (original, name) =>
      Object.hasOwn(vars, name) ? String(vars[name]) : original,
    );
  }
  window.StudioI18n = {
    languages,
    set,
    t,
    get lang() {
      return language;
    },
  };
})();
