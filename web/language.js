'use strict';
const english={
 "Не удалось декодировать исходное видео": "Could not decode the source video",
 "Нужен браузер с WebCodecs": "This browser needs WebCodecs support",
 "Кодек недоступен. Попробуйте меньшее разрешение.": "Codec unavailable. Try a lower resolution.",
 "Отменить": "Cancel",
 "Экспорт · ": "Exporting · ",
 "% · кадр ": "% · frame ",
 "Не все кадры закодированы": "Some frames could not be encoded",
 "Готово · ": "Done · ",
 " кадров · ": " frames · ",
 " · без звука": " · no audio",
 "Экспорт отменён": "Export canceled",
 "Ошибка экспорта · ": "Export failed · ",
 "Сохранено · ": "Saved · ",
 "Не удалось сохранить файл · ": "Could not save file · ",
 "Дождитесь расчёта палитры": "Wait for the palette to finish processing",
 "Проверьте формат файла Bitframe": "Check the Bitframe file format",
 "Палитра загружена · ": "Palette loaded · ",
 "Пресет загружен": "Preset loaded",
 "Выберите файл палитры .palette.json": "Choose a .palette.json file",
 "Выберите файл настроек .preset.json": "Choose a .preset.json file",
 "Не удалось загрузить файл. Выберите JSON палитры или пресета Bitframe.": "Could not load file. Choose a Bitframe palette or preset JSON file.",
 "Размытие": "Blur",
 "Контраст": "Contrast",
 "Яркость": "Brightness",
 "Насыщенность": "Saturation",
 "Сбросить коррекцию": "Reset adjustments",
 "Отключите Ч/Б, чтобы увидеть цвета.": "Turn off B&W to see colors.",
 "Профиль по яркости кадра": "Profile mapped to frame luminance",
 "Заменённые оттенки применяются ко всему ролику.": "Color replacements apply to the entire video.",
 "Единая палитра видео": "One palette for the video",
 "Палитра кадра": "Frame palette",
 " · найдено цветов: ": " · colors found: ",
 "Профиль по яркости": "Luminance profile",
 " · замены переносятся по близости исходных оттенков": " · replacements follow similar source colors",
 "Цвет ": "Color ",
 "Не удалось прочитать видео": "Could not read the video",
 "Анализ ролика · ": "Analyzing video · ",
 "Подбираю цвета…": "Finding colors…",
 "Термография": "Thermal",
 "Газета": "Newspaper",
 "Аркада": "Arcade",
 "Ризография": "Risograph",
 "Янтарь": "Amber",
 "Не удалось изменить библиотеку. Проверьте данные и доступ к хранилищу.": "Could not update the library. Check your data and browser storage permissions.",
 "Удалить палитру «": "Delete palette «",
 "» из браузера": "» from this browser",
 "Палитра изменилась в другой вкладке. Проверьте список.": "The palette changed in another tab. Check the list.",
 "Удалена палитра «": "Deleted palette «",
 "Авто · K-Means": "Auto · K-Means",
 "Мои · ": "My palettes · ",
 "Выберите другое имя для своей палитры": "Choose a different palette name",
 "Заменить палитру «": "Replace palette «",
 "Сохранена палитра «": "Saved palette «",
 "Убрать": "Remove",
 "Дождитесь палитры с двумя или более цветами": "Wait for a palette with at least two colors",
 "Магма": "Magma",
 "Кислота": "Acid",
 "Кобальт": "Cobalt",
 "Дуотон": "Duotone",
 "Моно": "Mono",
 "Битмап": "Bitmap",
 "Карта градиента": "Gradient map",
 "Постеризация": "Posterize",
 "Только пикселизация": "Pixelate only",
 "Метод битмапа": "Bitmap method",
 "Палитра градиента": "Gradient palette",
 "Палитры…": "Palettes…",
 "Развернуть": "Reverse",
 "Перетащите точку для смещения цвета. Нажмите, чтобы изменить цвет.": "Drag a stop to move it. Click to change its color.",
 "HEX или ссылка Coolors": "HEX or Coolors URL",
 "Применить": "Apply",
 "Введите от 2 до 12 цветов, например #001133 #ff8800": "Enter 2 to 12 colors, for example #001133 #ff8800",
 "Цветной": "Color",
 "Маска": "Mask",
 "Чёрно-белый": "B&W",
 "Инверсия": "Invert",
 "Уменьшить масштаб": "Zoom out",
 "Увеличить масштаб": "Zoom in",
 "Вписать изображение в окно": "Fit image to window",
 "Предпросмотр": "Preview",
 "Цвета из K-Means без чёрной маски.": "K-Means colors without the black mask.",
 "Ячеек по ширине": "Cells across",
 "Порог": "Threshold",
 "Интенсивность дизеринга, %": "Dithering intensity, %",
 "0% — ближайший цвет палитры. 100% — исходный рисунок.": "0% uses the nearest palette color. 100% keeps the full pattern.",
 "Коэффициент": "Factor",
 "Уровни": "Levels",
 "Недопустимый размер": "Invalid dimensions",
 "Оригинал ": "Original ",
 "Уменьшенный просмотр · PNG ": "Scaled preview · PNG ",
 "Размер уменьшен пропорционально": "Scaled down to preserve aspect ratio",
 "Обработка на устройстве · без звука": "Processed on device · no audio",
 "Вся обработка на устройстве": "All processing is local",
 "Файлы не отправляются на сервер": "Your files are not uploaded to a server",
 " с": " s",
 "Пауза": "Pause",
 "Воспроизвести": "Play",
 "Ошибка воспроизведения": "Playback failed",
 "Ошибка отрисовки. Измените настройки или откройте другой файл.": "Rendering failed. Change the settings or open another file.",
 "Загрузка · ": "Loading · ",
 "Нажмите «Воспроизвести», чтобы запустить видео": "Tap Play to start the video",
 "Файл не открылся за 30 секунд. Попробуйте выбрать его из «Файлов».": "The file did not open within 30 seconds. Try selecting it from Files.",
 "Не удалось прочитать видео. Попробуйте MP4 с кодеком H.264.": "Could not read the video. Try an H.264 MP4.",
 "Не удалось открыть файл. Попробуйте MP4, WebM, JPG или PNG.": "Could not open file. Try MP4, WebM, JPG or PNG.",
 "Пустой файл. Уменьшите разрешение.": "Empty file. Reduce the resolution.",
 "Недостаточно памяти для PNG. Уменьшите размер.": "Not enough memory for PNG. Reduce the dimensions.",
 "Не удалось создать PNG": "Could not create PNG",
 "PNG сохранён": "PNG saved",
 "Сохранение отменено": "Save canceled",
 "Воспроизведение / пауза (пробел)": "Play / pause (Space)",
 "Хранилище недоступно": "Storage unavailable",
 "Bitframe • Локальная студия": "Bitframe • Local studio",
 "Открыть файл": "Open file",
 "Демо · Рельеф": "Demo · Relief",
 "Показать оригинал": "Show original",
 "Показать результат": "Show result",
 "Пресеты": "Presets",
 "Палитры": "Palettes",
 "Экспорт": "Export",
 "Сбросить": "Reset",
 "По размеру окна": "Fit",
 "Открыть": "Open",
 "Размер экспорта": "Export size",
 "Исходное разрешение": "Original resolution",
 "Кадры в папку": "Frames to folder",
 "Чёрно-белая маска": "Black and white mask",
 "Файл уже существует: ": "File already exists: ",
 " · сохранено кадров: ": " · frames saved: ",
 "Для выбора папки откройте Bitframe в Chrome или Edge на компьютере": "Open Bitframe in desktop Chrome or Edge to choose a folder",
 "Без звука": "Muted",
 "Недостаточно памяти. Уменьшите размер.": "Not enough memory. Reduce dimensions.",
 "Метод": "Method",
 "Повторять": "Loop",
 "Масштаб": "Zoom",
 "Позиция": "Position",
 "Цикл": "Loop",
 "Ускорение GPU": "GPU acceleration",
 "мс/кадр": "ms/frame",
 "— мс/кадр": "— ms/frame",
 "Время отрисовки предпросмотра в основном потоке. Не замер GPU или экспорта.": "Preview rendering time on the main thread. Not GPU completion or export time.",
 "Перетащите видео или фото сюда": "Drop a video or photo here",
 "Ширина ": "Width ",
 "Сохранять пропорции": "Lock aspect ratio",
 "Пропорции": "Lock ratio",
 "Высота ": "Height ",
 "Исходный размер": "Original size",
 "Цвет ячеек": "Cell color",
 "Средний цвет": "Average color",
 "Подбор палитры": "Palette sampling",
 "Каждый кадр": "Each frame",
 "Весь ролик": "Entire video",
 "Цветов": "Colors",
 "Профиль палитры": "Palette profile",
 "Пересчитать": "Recalculate",
 "Вернуть цвета": "Restore colors",
 "Библиотека повреждена или недоступна. Запись отключена. Сохраните палитру в файл.": "Library unavailable or corrupted. Saving is disabled. Save your palette to a file.",
 "Название палитры": "Palette name",
 "В библиотеку": "Add to library",
 "Палитра в файл": "Save palette",
 "Из файла…": "Load file…",
 "Нажмите цвет для замены, перетащите для обмена. ": "Click to replace a color, drag to swap. ",
 "Чёрная маска добавляется отдельно.": "The black mask is applied separately.",
 "Цветокоррекция": "Color adjustments",
 "Пресет обработки": "Processing preset",
 "Сохранить в файл": "Save to file",
 "Сброс": "Reset",
 "Язык": "Language"
};
const language=document.getElementById('language');
function tr(key){
 return language.value==='en' && Object.hasOwn(english,key)?english[key]:key
}
// Capture only the original UI, before filenames and user palettes are rendered.
const labels=[];
const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode,key=node.data;
 if(Object.hasOwn(english,key))labels.push(()=>node.data=tr(key))
}
for(const el of document.querySelectorAll('[title],[aria-label],[placeholder]')){
 for(const attr of ['title','aria-label','placeholder']){
  const key=el.getAttribute(attr);
  if(key)labels.push(()=>el.setAttribute(attr,tr(key)))
 }
}
function translatePage(){
 document.documentElement.lang=language.value;
 for(const render of labels)render()
}
language.value=navigator.language.startsWith('ru')?'ru':'en';
try{
 const saved=localStorage.getItem('bitframeLanguage');
 if(saved==='ru'||saved==='en')language.value=saved
}catch{}
translatePage();
language.onchange=()=>{
 try{localStorage.setItem('bitframeLanguage',language.value)}catch{}
 translatePage();
 if(typeof renderPreviewTiming==='function')renderPreviewTiming();
 updatePlayLabel();updateViewLabels();
 $('native').title=tr('Оригинал ')+$('native').dataset.size;
 const draft=document.querySelector('#extras input[type=text]')?.value;
 editor();
 if(draft)document.querySelector('#extras input[type=text]').value=draft;
 message(tr('Обработка на устройстве · без звука'))
};
