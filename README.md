# Три рубежа

Карточная битва на двоих: три ряда, две жизни, колода королевства Стужень. Работает в браузере на компьютере и телефоне.

Механика жанра (раунды, пасы, погода, лазутчики, лекари, герои) собрана по открытым правилам. Мир, герои, тексты, состав колоды, рисунки, музыка и звуки сделаны для этой игры.

## Как устроено
- `src/rules.js`: правила, карты, вожди, подсчёт силы. Имена и описания карт меняются здесь.
- `src/bot.js`: соперник для пробной партии.
- `src/app.js`, `src/style.css`: экраны и стол.
- `src/art/`, `src/art.css`: рисунки карт; `src/icons.js`: значки (SVG).
- `src/audio/`: музыка и звуки, их создаёт `tools/audio.py`.
- `src/net.js`: вход, комнаты и чат через Supabase. База и аккаунты общие со «Следами древних», партии помечены `state.game = 'rubezhi'`.

## Команды
- `npm install`, затем `npm run build`: сайт в `dist/` и один файл `tri-rubezha-bot.html` для игры с ботом без интернета.
- `npm test`: правила и бот.
- `node test/e2e.mjs`: партии в настоящем браузере (как запустить, написано в начале файла).

При каждом изменении в `main` сайт публикуется на GitHub Pages.

## Проверка баланса

Силы карт и вожди подобраны по партиям бот против бота:

- `node tools/balance.mjs 25000`: доля побед вождей, преимущество первого хода, вклад каждой карты;
- `node tools/styles.mjs`: стили колод друг против друга и цена вовремя сказанного паса;
- `node tools/counter.mjs`: поиск ответа на каждую колоду;
- `node tools/tune.mjs`: подбор весов бота. После заметных правок сил запускать первым.

## Рисунки

Фрагменты картин из открытой коллекции музея Метрополитен (общественное достояние, CC0) с нашей цветокоррекцией. Машины и рог: свои 3D-модели. Всё собирает `tools/paint/cards.py`.

- [Sunrise on the Matterhorn](https://www.metmuseum.org/art/collection/search/10158), Albert Bierstadt
- [The Titan's Goblet](https://www.metmuseum.org/art/collection/search/10499), Thomas Cole
- [Mannequin in the Snow](https://www.metmuseum.org/art/collection/search/12131), John Singer Sargent
- [Trappers](https://www.metmuseum.org/art/collection/search/12811), Jonathan K. Trego
- [The Coppersmith](https://www.metmuseum.org/art/collection/search/13132), Edgar Melville Ward
- [Crow Flying in the Snow](https://www.metmuseum.org/art/collection/search/54640), Kawanabe Kyōsai 河鍋暁斎
- [Grizzly Bear, from the Quadrupeds series (N21) for Allen & Ginter Cigarettes](https://www.metmuseum.org/art/collection/search/409140), Allen & Ginter
- [Portrait of an Old Woman](https://www.metmuseum.org/art/collection/search/435597), Jacob Backer
- [Judith](https://www.metmuseum.org/art/collection/search/435649), Benjamin-Constant (Jean-Joseph-Benjamin Constant)
- [Portrait of a Man in Armor with Two Pages](https://www.metmuseum.org/art/collection/search/435722), Paris Bordon
- [Sir John Shurley of Isfield (1565–1632)](https://www.metmuseum.org/art/collection/search/435778), British Painter
- [Katharina Merian](https://www.metmuseum.org/art/collection/search/435804), Hans Brosamer
- [Portrait of a Carthusian](https://www.metmuseum.org/art/collection/search/435896), Petrus Christus
- [Sibylle](https://www.metmuseum.org/art/collection/search/435984), Camille Corot
- [The Forge](https://www.metmuseum.org/art/collection/search/436118), Léonard Defrance
- [Self-Portrait](https://www.metmuseum.org/art/collection/search/436258), Anthony van Dyck
- [Study Head of an Old Man with a White Beard](https://www.metmuseum.org/art/collection/search/436260), Anthony van Dyck
- [Bearded Man with a Velvet Cap](https://www.metmuseum.org/art/collection/search/436309), Govert Flinck
- [Evening: Landscape with an Aqueduct](https://www.metmuseum.org/art/collection/search/436455), Théodore Géricault
- [José Costa y Bonells (died l870), Called Pepito](https://www.metmuseum.org/art/collection/search/436546), Goya (Francisco de Goya y Lucientes)
- [The Empress Elizabeth of Russia (1709–1762) on Horseback, Attended by a Page](https://www.metmuseum.org/art/collection/search/436590), Georg Christoph Grooth
- [Young Man and Woman in an Inn](https://www.metmuseum.org/art/collection/search/436616), Frans Hals
- [Barbara Claes (died 1663, called “Malle Babbe”)](https://www.metmuseum.org/art/collection/search/436628), Frans Hals
- [The Musician](https://www.metmuseum.org/art/collection/search/436642), Bartholomeus van der Helst
- [Derick Berck of Cologne](https://www.metmuseum.org/art/collection/search/436659), Hans Holbein the Younger
- [Peacocks](https://www.metmuseum.org/art/collection/search/436671), Melchior d' Hondecoeter
- [Peasant Girl with a White Headcloth](https://www.metmuseum.org/art/collection/search/436867), Wilhelm Leibl
- [Madame Bergeret de Frouville as Diana](https://www.metmuseum.org/art/collection/search/437183), Jean Marc Nattier
- [January: Cernay, near Rambouillet](https://www.metmuseum.org/art/collection/search/437269), Léon-Germain Pelouse
- [Bellona](https://www.metmuseum.org/art/collection/search/437389), Rembrandt (Rembrandt van Rijn)
- [The Standard Bearer (probably Floris Soop, 1604–1657)](https://www.metmuseum.org/art/collection/search/437395), Rembrandt (Rembrandt van Rijn)
- [Man in Armor (Mars?)](https://www.metmuseum.org/art/collection/search/437416), Rembrandt
- [Man with a Beard](https://www.metmuseum.org/art/collection/search/437418), Rembrandt
- [Self-Portrait](https://www.metmuseum.org/art/collection/search/437508), Salvator Rosa
- [Wolf and Fox Hunt](https://www.metmuseum.org/art/collection/search/437536), Peter Paul Rubens
- [Old Woman Praying](https://www.metmuseum.org/art/collection/search/437757), Matthias Stom
- [Portrait of a Boy with a Falcon](https://www.metmuseum.org/art/collection/search/437861), Wallerant Vaillant
- [Sunset after a Storm on the Coast of Sicily](https://www.metmuseum.org/art/collection/search/437975), Andreas Achenbach
- [A Winter Landscape with Ice Skaters and an Imaginary Castle](https://www.metmuseum.org/art/collection/search/438373), Christoffel van den Berghe
- [Saint George](https://www.metmuseum.org/art/collection/search/438691), Carlo Crivelli
- [A Storm off the Normandy Coast](https://www.metmuseum.org/art/collection/search/438950), Eugène Isabey
- [Wanderer in the Storm](https://www.metmuseum.org/art/collection/search/439333), Julius von Leypold
- [Saint Jerome as Scholar](https://www.metmuseum.org/art/collection/search/459088), El Greco (Domenikos Theotokopoulos)
