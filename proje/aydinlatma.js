/* ==========================================================
   KVKK aydınlatma metni · TASLAK
   Yayından önce hukuk danışmanı tarafından incelenmeli, [köşeli parantez]
   içindeki alanlar doldurulmalıdır. Metin her değiştiğinde
   proje.js → form.aydinlatmaSurumu güncellenmelidir.
   {firmalar} ve {proje} otomatik doldurulur.
   ========================================================== */
window.AYDINLATMA = {
  tr: `
<p class="taslak"><strong>Taslak.</strong> Bu metin yayından önce hukuk danışmanı tarafından incelenecek ve tamamlanacaktır.</p>
<p>6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, {proje} web sitesindeki bilgi talep formu aracılığıyla paylaştığınız kişisel verileriniz hakkında sizi bilgilendirmek isteriz.</p>
<h3>1. Veri sorumlusu</h3>
<p>{firmalar} ("Şirketler"). Adres: [doldurulacak] · MERSİS: [doldurulacak] · İletişim: [doldurulacak]</p>
<h3>2. İşlenen kişisel veriler</h3>
<ul>
  <li>Kimlik ve iletişim: ad soyad, telefon numarası, e-posta adresi (isteğe bağlı)</li>
  <li>Talep bilgileri: iletişim tercihi, ilgilenilen daireler, mesaj içeriği, dil tercihi</li>
  <li>İşlem güvenliği: başvuru zamanı ve IP adresinizin geri döndürülemez özeti (kötüye kullanımı önlemek için)</li>
</ul>
<h3>3. İşleme amaçları ve hukuki sebepler</h3>
<ul>
  <li>Bilgi talebinizi yanıtlamak ve sizinle iletişime geçmek: bir sözleşmenin kurulmasıyla doğrudan ilgili olması (KVKK m. 5/2-c)</li>
  <li>Formun kötüye kullanımını ve istenmeyen gönderileri önlemek: meşru menfaat (KVKK m. 5/2-f)</li>
  <li>Yeni projeler ve kampanyalar hakkında bilgilendirme: yalnızca ilgili kutuyu işaretlediyseniz açık rızanız (KVKK m. 5/1)</li>
</ul>
<h3>4. Aktarım</h3>
<p>Verileriniz, talebinizin yanıtlanması için Şirketlerin satış ekipleriyle ve web sitesinin barındırma ile e-posta hizmetlerini sağlayan iş ortaklarıyla paylaşılır. Bu hizmet sağlayıcıların sunucuları yurt dışında bulunabilir; aktarım KVKK m. 9 kapsamında [standart sözleşme / doldurulacak] ile yapılır. Yasal zorunluluk hâlinde yetkili kamu kurumlarıyla paylaşılabilir.</p>
<h3>5. Toplama yöntemi</h3>
<p>Verileriniz bu web sitesindeki form aracılığıyla elektronik ortamda toplanır.</p>
<h3>6. Saklama süresi</h3>
<p>[Doldurulacak; örneğin talebin sonuçlanmasından itibaren 2 yıl.] Süre sonunda verileriniz silinir, yok edilir veya anonim hâle getirilir.</p>
<h3>7. Haklarınız</h3>
<p>KVKK m. 11 uyarınca; verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işleme amacını öğrenme, aktarıldığı kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucu aleyhinize bir sonuca itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.</p>
<p>Başvurularınızı [e-posta / posta adresi] üzerinden iletebilirsiniz. Pazarlama iletilerine verdiğiniz onayı dilediğiniz zaman geri alabilirsiniz.</p>`,

  en: `
<p class="taslak"><strong>Draft.</strong> This notice will be reviewed and completed by legal counsel before publication.</p>
<p>Under Turkish Personal Data Protection Law No. 6698 ("KVKK"), we would like to inform you about the personal data you share through the enquiry form on the {proje} website.</p>
<h3>1. Data controller</h3>
<p>{firmalar} (the "Companies"). Address: [to be completed] · Registration no.: [to be completed] · Contact: [to be completed]</p>
<h3>2. Personal data processed</h3>
<ul>
  <li>Identity and contact: full name, phone number, email address (optional)</li>
  <li>Enquiry details: preferred contact channel, apartments of interest, message, language</li>
  <li>Security: time of submission and an irreversible hash of your IP address (to prevent abuse)</li>
</ul>
<h3>3. Purposes and legal grounds</h3>
<ul>
  <li>Responding to your enquiry and contacting you: processing directly related to entering into a contract (KVKK Art. 5/2-c)</li>
  <li>Preventing abuse of the form and spam: legitimate interest (KVKK Art. 5/2-f)</li>
  <li>Sending news about new projects and offers: only with your explicit consent, if you ticked the relevant box (KVKK Art. 5/1)</li>
</ul>
<h3>4. Transfers</h3>
<p>Your data is shared with the Companies' sales teams and with the providers of the website's hosting and email services in order to respond to your enquiry. These providers' servers may be located outside Türkiye; such transfers are made under KVKK Art. 9 by means of [standard contractual clauses / to be completed]. Data may be disclosed to public authorities where required by law.</p>
<h3>5. Method of collection</h3>
<p>Your data is collected electronically through the form on this website.</p>
<h3>6. Retention</h3>
<p>[To be completed; e.g. 2 years after your enquiry is concluded.] Data is then deleted, destroyed or anonymised.</p>
<h3>7. Your rights</h3>
<p>Under KVKK Art. 11 you have the right to learn whether your data is processed and to request information about it, to learn the purpose of processing and the recipients, to request correction, deletion or destruction, to request that recipients be notified, to object to results produced solely by automated analysis, and to claim compensation for damage caused by unlawful processing.</p>
<p>You can submit requests via [email / postal address]. You may withdraw your consent to marketing messages at any time.</p>`,

  ru: `
<p class="taslak"><strong>Черновик.</strong> Текст будет проверен и дополнен юристом перед публикацией.</p>
<p>В соответствии с Законом Турецкой Республики № 6698 «О защите персональных данных» (KVKK) сообщаем, как обрабатываются данные, которые вы указываете в форме запроса на сайте {proje}.</p>
<h3>1. Оператор данных</h3>
<p>{firmalar} («Компании»). Адрес: [будет указан] · Регистрационный номер: [будет указан] · Контакты: [будут указаны]</p>
<h3>2. Обрабатываемые данные</h3>
<ul>
  <li>Идентификационные и контактные: имя и фамилия, номер телефона, адрес эл. почты (необязательно)</li>
  <li>Сведения о запросе: предпочтительный способ связи, интересующие квартиры, текст сообщения, язык</li>
  <li>Безопасность: время отправки и необратимый хеш вашего IP-адреса (для защиты от злоупотреблений)</li>
</ul>
<h3>3. Цели и правовые основания</h3>
<ul>
  <li>Ответ на ваш запрос и связь с вами: обработка, непосредственно связанная с заключением договора (ст. 5/2-c KVKK)</li>
  <li>Защита формы от злоупотреблений и спама: законный интерес (ст. 5/2-f KVKK)</li>
  <li>Информирование о новых проектах и предложениях: только с вашего явного согласия, если вы отметили соответствующий флажок (ст. 5/1 KVKK)</li>
</ul>
<h3>4. Передача данных</h3>
<p>Для ответа на запрос данные передаются отделам продаж Компаний, а также поставщикам услуг хостинга и электронной почты сайта. Серверы этих поставщиков могут находиться за пределами Турции; передача осуществляется в соответствии со ст. 9 KVKK на основании [стандартных договорных условий / будет указано]. По требованию закона данные могут быть переданы уполномоченным государственным органам.</p>
<h3>5. Способ сбора</h3>
<p>Данные собираются в электронном виде через форму на этом сайте.</p>
<h3>6. Срок хранения</h3>
<p>[Будет указан; например, 2 года после завершения работы по запросу.] По истечении срока данные удаляются, уничтожаются или обезличиваются.</p>
<h3>7. Ваши права</h3>
<p>Согласно ст. 11 KVKK вы вправе узнать, обрабатываются ли ваши данные, запросить сведения о них, узнать цель обработки и получателей, потребовать исправления, удаления или уничтожения данных и уведомления об этом получателей, возразить против выводов, сделанных исключительно автоматизированной обработкой, и требовать возмещения ущерба при незаконной обработке.</p>
<p>Запросы можно направить по адресу: [эл. почта / почтовый адрес]. Согласие на получение рекламных сообщений можно отозвать в любой момент.</p>`,
};
