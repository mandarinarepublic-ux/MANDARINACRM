((function () {
  if (!document.getElementById("est-cfg")) {
    var f = {
        cmPerWidth: 135,
        views: {
          frente: {
            img: "img/est7-hoodie-regular-frente.webp",
            area: [0.33, 0.27, 0.67, 0.57],
          },
          espalda: {
            img: "img/est7-hoodie-regular-espalda.webp",
            area: [0.33, 0.31, 0.67, 0.8],
          },
          derecha: {
            img: "img/est7-hoodie-regular-derecha.webp",
            area: [0.41, 0.27, 0.59, 0.83],
          },
          izquierda: {
            img: "img/est7-hoodie-regular-izquierda.webp",
            area: [0.41, 0.27, 0.59, 0.83],
          },
        },
        colors: [
          { name: "Agua marina jaspeado", hex: "#BAD6E2", jasp: !0 },
          { name: "Agua marina", hex: "#6DC1E5", jasp: !1 },
          { name: "Celeste", hex: "#5896DF", jasp: !1 },
          { name: "Azul cielo", hex: "#2F64CC", jasp: !1 },
          { name: "Cardenillo", hex: "#017ED8", jasp: !1 },
          { name: "Azul el\xE9ctrico", hex: "#2810F8", jasp: !1 },
          { name: "\xCDndigo", hex: "#19326B", jasp: !1 },
          { name: "Azul rey", hex: "#0A226C", jasp: !1 },
          { name: "Verde agua", hex: "#94FEB6", jasp: !1 },
          { name: "Verde ne\xF3n", hex: "#4AFF00", jasp: !1 },
          { name: "Verde perico", hex: "#14D16A", jasp: !1 },
          { name: "Verde manzana", hex: "#099041", jasp: !1 },
          { name: "Verde oliva", hex: "#4A8531", jasp: !1 },
          { name: "Verde militar", hex: "#2B592A", jasp: !1 },
          { name: "Verde pino", hex: "#035223", jasp: !1 },
          { name: "Verde botella", hex: "#002A12", jasp: !1 },
          { name: "Gris jaspeado", hex: "#B6B7B9", jasp: !0 },
          { name: "Blanco jaspeado", hex: "#F1F1F1", jasp: !0 },
          { name: "Blanco", hex: "#FFFFFF", jasp: !1 },
          { name: "Beige claro", hex: "#EFE4D0", jasp: !1 },
          { name: "Mel\xF3n", hex: "#FFEBD8", jasp: !1 },
          { name: "Rosa pastel", hex: "#FBCFE8", jasp: !1 },
          { name: "Fucsia ne\xF3n", hex: "#FF70B0", jasp: !1 },
          { name: "Rosado", hex: "#FDAAD6", jasp: !1 },
          { name: "Rojo", hex: "#FE0000", jasp: !1 },
          { name: "Vino", hex: "#780001", jasp: !1 },
          { name: "Camote", hex: "#32104D", jasp: !1 },
          { name: "Magenta", hex: "#65025D", jasp: !1 },
          { name: "Lila medio", hex: "#AA7BBF", jasp: !1 },
          { name: "Morado jaspeado", hex: "#BA98B8", jasp: !0 },
          { name: "Beige oscuro", hex: "#D9C5A5", jasp: !1 },
          { name: "Amarillo pastel", hex: "#FFFB98", jasp: !1 },
          { name: "Papaya", hex: "#FABC1D", jasp: !1 },
          { name: "Naranja ne\xF3n", hex: "#FF7E3D", jasp: !1 },
          { name: "Naranja", hex: "#FE5500", jasp: !1 },
          { name: "Ladrillo", hex: "#DB3400", jasp: !1 },
          { name: "Arena", hex: "#F8F7B9", jasp: !1 },
          { name: "Capuchino", hex: "#C4B480", jasp: !1 },
          { name: "Caf\xE9", hex: "#391507", jasp: !1 },
          { name: "Amarillo ne\xF3n", hex: "#CFFF31", jasp: !1 },
          { name: "Azul marino", hex: "#01184C", jasp: !1 },
          { name: "Turquesa", hex: "#06766A", jasp: !1 },
          { name: "Menta", hex: "#3DDAA7", jasp: !1 },
          { name: "Negro", hex: "#000000", jasp: !1 },
          { name: "Gris rat\xF3n", hex: "#383735", jasp: !1 },
          { name: "Coral", hex: "#FF687B", jasp: !1 },
          { name: "Palo de rosa", hex: "#C15471", jasp: !1 },
          { name: "Gris cemento", hex: "#88898B", jasp: !1 },
          { name: "Fucsia", hex: "#FF195A", jasp: !1 },
          { name: "Amarillo bandera", hex: "#EFEA08", jasp: !1 },
          { name: "Amarillo ma\xEDz", hex: "#F9CA08", jasp: !1 },
          { name: "Amarillo miel", hex: "#FFB810", jasp: !1 },
        ],
        toppings: {
          est10: 43078363250821,
          est20: 43078363283589,
          est29: 43078363316357,
          est42: 43078363349125,
          reg42: 43078363381893,
          est50: 43131666727045,
          est60: 43131666759813,
          reg50: 43131666792581,
          reg60: 43131666825349,
          btxt: 43078363414661,
          b8: 43078363447429,
          b15: 43078363480197,
          b25: 43078363512965,
          b30: 43078363545733,
        },
        lib: [
          {
            t: "Nuevos",
            img: "img/ind-lib-tin1.webp",
            d: [
              { id: "DTIN-01", n: "Sin prisa", r: [4, 5, 592, 589], o: 2 },
              { id: "DTIN-01N", n: "Sin prisa", r: [604, 5, 592, 589], o: 1 },
              { id: "DTIN-02", n: "Vuela", r: [1204, 157, 592, 286], o: 2 },
              { id: "DTIN-02N", n: "Vuela", r: [1804, 157, 592, 286], o: 1 },
              {
                id: "DTIN-03",
                n: "Vuelve a ti",
                r: [2404, 23, 592, 553],
                o: 2,
              },
              { id: "DTIN-03N", n: "Vuelve a ti", r: [4, 623, 592, 553], o: 1 },
              {
                id: "DTIN-04",
                n: "Casi un \xE1ngel",
                r: [605, 604, 589, 592],
                o: 2,
              },
              {
                id: "DTIN-04N",
                n: "Casi un \xE1ngel",
                r: [1205, 604, 589, 592],
                o: 1,
              },
              { id: "DTIN-05", n: "Florecer", r: [1830, 604, 540, 592], o: 2 },
              { id: "DTIN-05N", n: "Florecer", r: [2430, 604, 540, 592], o: 1 },
              {
                id: "DTIN-06",
                n: "No estoy disponible",
                r: [4, 1213, 592, 573],
                o: 2,
              },
              {
                id: "DTIN-06N",
                n: "No estoy disponible",
                r: [604, 1213, 592, 573],
                o: 1,
              },
              {
                id: "DTIN-07",
                n: "Coraz\xF3n salvaje",
                r: [1213, 1204, 573, 592],
                o: 2,
              },
              {
                id: "DTIN-07N",
                n: "Coraz\xF3n salvaje",
                r: [1813, 1204, 573, 592],
                o: 1,
              },
              {
                id: "DTIN-08",
                n: "Te encuentro",
                r: [2404, 1282, 592, 436],
                o: 2,
              },
              {
                id: "DTIN-08N",
                n: "Te encuentro",
                r: [4, 1882, 592, 436],
                o: 1,
              },
              { id: "DTIN-09", n: "Calma", r: [604, 1804, 592, 592], o: 2 },
              { id: "DTIN-09N", n: "Calma", r: [1204, 1804, 592, 592], o: 1 },
              {
                id: "DTIN-10",
                n: "Domingo lento",
                r: [1826, 1804, 547, 592],
                o: 2,
              },
              {
                id: "DTIN-10N",
                n: "Domingo lento",
                r: [2426, 1804, 547, 592],
                o: 1,
              },
              {
                id: "DTIN-11",
                n: "Qui\xE9reme bonito",
                r: [5, 2404, 589, 592],
                o: 2,
              },
              {
                id: "DTIN-11N",
                n: "Qui\xE9reme bonito",
                r: [605, 2404, 589, 592],
                o: 1,
              },
              {
                id: "DTIN-12",
                n: "Todo llega",
                r: [1217, 2404, 566, 592],
                o: 2,
              },
              {
                id: "DTIN-12N",
                n: "Todo llega",
                r: [1817, 2404, 566, 592],
                o: 1,
              },
              {
                id: "DTIN-13",
                n: "Las cosas peque\xF1as",
                r: [2404, 2409, 592, 582],
                o: 2,
              },
              {
                id: "DTIN-13N",
                n: "Las cosas peque\xF1as",
                r: [4, 3009, 592, 582],
                o: 1,
              },
              { id: "DTIN-14", n: "Nocturno", r: [604, 3046, 592, 507], o: 2 },
              {
                id: "DTIN-14N",
                n: "Nocturno",
                r: [1204, 3046, 592, 507],
                o: 1,
              },
              {
                id: "DTIN-15",
                n: "Club de los que sienten",
                r: [1804, 3013, 592, 574],
                o: 2,
              },
              {
                id: "DTIN-15N",
                n: "Club de los que sienten",
                r: [2404, 3013, 592, 574],
                o: 1,
              },
            ],
            h: 3600,
          },
          {
            t: "Espalda \xE9pica",
            img: "img/ind-lib5-epi.webp",
            d: [
              { id: "DEPI-01", n: "Salvaje", r: [4, 10, 592, 580], o: 0 },
              { id: "DEPI-02", n: "No molestar", r: [616, 4, 567, 592], o: 0 },
              {
                id: "DEPI-03",
                n: "Ni santo ni diablo",
                r: [1229, 4, 542, 592],
                o: 1,
              },
              {
                id: "DEPI-04",
                n: "Fuera de este mundo",
                r: [1831, 4, 538, 592],
                o: 1,
              },
              {
                id: "DEPI-05",
                n: "S\xFAbele al volumen",
                r: [2417, 4, 565, 592],
                o: 0,
              },
              { id: "DEPI-06", n: "Vuela alto", r: [14, 604, 571, 592], o: 0 },
              { id: "DEPI-07", n: "No temas", r: [652, 604, 495, 592], o: 1 },
              {
                id: "DEPI-08",
                n: "Vivo de noche",
                r: [1204, 604, 591, 592],
                o: 0,
              },
              {
                id: "DEPI-09",
                n: "Amor propio",
                r: [1818, 604, 564, 592],
                o: 1,
              },
              {
                id: "DEPI-10",
                n: "Ya se me pas\xF3",
                r: [2404, 612, 592, 576],
                o: 1,
              },
              { id: "DEPI-11", n: "Renacer", r: [35, 1204, 529, 592], o: 0 },
              { id: "DEPI-12", n: "Saturno", r: [611, 1204, 577, 592], o: 1 },
              {
                id: "DEPI-13",
                n: "IND calavera",
                r: [1204, 1231, 592, 538],
                o: 1,
              },
              {
                id: "DEPI-14",
                n: "Odio los lunes",
                r: [1828, 1204, 544, 592],
                o: 0,
              },
              {
                id: "DEPI-15",
                n: "Gato de Halloween",
                r: [2505, 1204, 390, 592],
                o: 0,
              },
            ],
            h: 1800,
            x: 1,
          },
          {
            t: "Animales",
            img: "img/ind-lib3-anm.webp",
            d: [
              { id: "DANM-01", n: "Jaguar", r: [4, 77, 592, 446], o: 0 },
              {
                id: "DANM-02",
                n: "\xC1guila arco\xEDris",
                r: [645, 4, 509, 592],
                o: 0,
              },
              {
                id: "DANM-03",
                n: "\xC1guila mosaico",
                r: [1239, 4, 522, 592],
                o: 0,
              },
              { id: "DANM-04", n: "Harp\xEDa", r: [1849, 4, 501, 592], o: 0 },
              {
                id: "DANM-05",
                n: "Zorro blanco",
                r: [2556, 4, 288, 592],
                o: 0,
              },
              {
                id: "DANM-06",
                n: "Perro acuarela",
                r: [110, 604, 380, 592],
                o: 0,
              },
              {
                id: "DANM-07",
                n: "Yorkie de colores",
                r: [654, 604, 491, 592],
                o: 0,
              },
              {
                id: "DANM-08",
                n: "Beagle con flores",
                r: [1270, 604, 460, 592],
                o: 0,
              },
              { id: "DANM-09", n: "Mapache", r: [1820, 604, 560, 592], o: 0 },
              {
                id: "DANM-10",
                n: "Mono con aud\xEDfonos",
                r: [2493, 604, 414, 592],
                o: 0,
              },
              {
                id: "DANM-11",
                n: "Panda con gafas",
                r: [4, 1204, 592, 592],
                o: 0,
              },
              {
                id: "DANM-12",
                n: "Drag\xF3n lila",
                r: [639, 1204, 521, 592],
                o: 0,
              },
              { id: "DANM-13", n: "F\xE9nix", r: [1337, 1204, 326, 592], o: 0 },
              { id: "DANM-14", n: "Mariposa", r: [1804, 1296, 592, 408], o: 0 },
              {
                id: "DANM-15",
                n: "Osa con gafas",
                r: [2551, 1204, 297, 592],
                o: 0,
              },
            ],
            h: 1800,
            x: 1,
          },
          {
            t: "Amor",
            img: "img/ind-lib2-amo.webp",
            d: [
              {
                id: "CAMO-01",
                n: "A Slow Burning Love",
                r: [4, 101, 592, 397],
                o: 1,
              },
              {
                id: "CAMO-01N",
                n: "A Slow Burning Love",
                r: [604, 101, 592, 397],
                o: 2,
              },
              {
                id: "CAMO-02",
                n: "We Were a Coincidence",
                r: [1204, 106, 592, 387],
                o: 1,
              },
              {
                id: "CAMO-02N",
                n: "We Were a Coincidence",
                r: [1804, 106, 592, 387],
                o: 2,
              },
              {
                id: "CAMO-03",
                n: "In Every Lifetime",
                r: [2404, 86, 592, 428],
                o: 1,
              },
              {
                id: "CAMO-03N",
                n: "In Every Lifetime",
                r: [4, 686, 592, 428],
                o: 2,
              },
              {
                id: "CAMO-04",
                n: "Where I Belong",
                r: [604, 695, 592, 410],
                o: 1,
              },
              {
                id: "CAMO-04N",
                n: "Where I Belong",
                r: [1204, 695, 592, 410],
                o: 2,
              },
              {
                id: "CAMO-05",
                n: "Stay One More Chapter",
                r: [1804, 702, 592, 395],
                o: 1,
              },
              {
                id: "CAMO-05N",
                n: "Stay One More Chapter",
                r: [2404, 702, 592, 395],
                o: 2,
              },
              {
                id: "CAMO-06",
                n: "From Enemies to Lovers",
                r: [4, 1317, 592, 366],
                o: 1,
              },
              {
                id: "CAMO-06N",
                n: "From Enemies to Lovers",
                r: [604, 1317, 592, 366],
                o: 2,
              },
              {
                id: "CAMO-07",
                n: "Under the Same Sky",
                r: [1204, 1305, 592, 390],
                o: 1,
              },
              {
                id: "CAMO-07N",
                n: "Under the Same Sky",
                r: [1804, 1305, 592, 390],
                o: 2,
              },
              {
                id: "CAMO-08",
                n: "You, My Favorite Ending",
                r: [2404, 1325, 592, 349],
                o: 1,
              },
              {
                id: "CAMO-08N",
                n: "You, My Favorite Ending",
                r: [4, 1925, 592, 349],
                o: 2,
              },
              {
                id: "CAMO-09",
                n: "Love Again",
                r: [709, 1804, 382, 592],
                o: 1,
              },
              {
                id: "CAMO-10",
                n: "B\xE9same y luego podemos hablar",
                r: [1204, 1818, 592, 563],
                o: 0,
              },
            ],
            h: 2400,
          },
          {
            t: "Para dos",
            img: "img/ind-lib2-par.webp",
            d: [
              {
                id: "CPAR-01",
                n: "Mi mejor ruta",
                r: [4, 153, 592, 293],
                o: 1,
              },
              {
                id: "CPAR-01N",
                n: "Mi mejor ruta",
                r: [604, 153, 592, 293],
                o: 2,
              },
              {
                id: "CPAR-02",
                n: "Mi mejor compa\xF1\xEDa",
                r: [1204, 184, 592, 231],
                o: 1,
              },
              {
                id: "CPAR-02N",
                n: "Mi mejor compa\xF1\xEDa",
                r: [1804, 184, 592, 231],
                o: 2,
              },
              {
                id: "CPAR-03",
                n: "Mi copiloto favorita",
                r: [2404, 189, 592, 222],
                o: 1,
              },
              {
                id: "CPAR-03N",
                n: "Mi copiloto favorita",
                r: [4, 789, 592, 222],
                o: 2,
              },
              {
                id: "CPAR-04",
                n: "Mi piloto favorito",
                r: [604, 785, 592, 230],
                o: 1,
              },
              {
                id: "CPAR-04N",
                n: "Mi piloto favorito",
                r: [1204, 785, 592, 230],
                o: 2,
              },
              {
                id: "CPAR-05",
                n: "Yo llevo el volante",
                r: [1804, 798, 592, 204],
                o: 1,
              },
              {
                id: "CPAR-05N",
                n: "Yo llevo el volante",
                r: [2404, 798, 592, 204],
                o: 2,
              },
              {
                id: "CPAR-06",
                n: "Yo elijo la m\xFAsica",
                r: [4, 1394, 592, 211],
                o: 1,
              },
              {
                id: "CPAR-06N",
                n: "Yo elijo la m\xFAsica",
                r: [604, 1394, 592, 211],
                o: 2,
              },
              {
                id: "CPAR-07",
                n: "T\xFA, yo y la carretera",
                r: [1204, 1400, 592, 200],
                o: 1,
              },
              {
                id: "CPAR-07N",
                n: "T\xFA, yo y la carretera",
                r: [1804, 1400, 592, 200],
                o: 2,
              },
              {
                id: "CPAR-08",
                n: "T\xFA, yo y mil destinos",
                r: [2404, 1396, 592, 207],
                o: 1,
              },
              {
                id: "CPAR-08N",
                n: "T\xFA, yo y mil destinos",
                r: [4, 1996, 592, 207],
                o: 2,
              },
              {
                id: "CPAR-09",
                n: "Contigo a cualquier parte",
                r: [604, 1924, 592, 352],
                o: 1,
              },
              {
                id: "CPAR-09N",
                n: "Contigo a cualquier parte",
                r: [1204, 1924, 592, 352],
                o: 2,
              },
              {
                id: "CPAR-10",
                n: "Mi destino eres t\xFA",
                r: [1804, 1972, 592, 255],
                o: 1,
              },
              {
                id: "CPAR-10N",
                n: "Mi destino eres t\xFA",
                r: [2404, 1972, 592, 255],
                o: 2,
              },
              {
                id: "CPAR-11",
                n: "Nacido para ser piloto",
                r: [4, 2560, 592, 280],
                o: 1,
              },
              {
                id: "CPAR-11N",
                n: "Nacido para ser piloto",
                r: [604, 2560, 592, 280],
                o: 2,
              },
              {
                id: "CPAR-12",
                n: "Princesa de copiloto",
                r: [1204, 2545, 592, 310],
                o: 1,
              },
              {
                id: "CPAR-12N",
                n: "Princesa de copiloto",
                r: [1804, 2545, 592, 310],
                o: 2,
              },
            ],
            h: 3e3,
          },
          {
            t: "Frases",
            img: "img/ind-lib2-fra.webp",
            d: [
              {
                id: "CFRA-01",
                n: "Amo a mi novia loca",
                r: [4, 107, 592, 385],
                o: 0,
              },
              {
                id: "CFRA-02",
                n: "Too hot to text first",
                r: [604, 134, 592, 332],
                o: 1,
              },
              {
                id: "CFRA-02N",
                n: "Too hot to text first",
                r: [1204, 134, 592, 332],
                o: 2,
              },
              {
                id: "CFRA-03",
                n: "Arruinar tu vida",
                r: [1804, 239, 592, 121],
                o: 0,
              },
              {
                id: "CFRA-04",
                n: "Mi ex es mi fan #1",
                r: [2404, 9, 592, 581],
                o: 1,
              },
              {
                id: "CFRA-04N",
                n: "Mi ex es mi fan #1",
                r: [4, 609, 592, 581],
                o: 2,
              },
              {
                id: "CFRA-05",
                n: "Le cont\xE9 a ChatGPT",
                r: [604, 649, 592, 501],
                o: 0,
              },
              {
                id: "CFRA-06",
                n: "Mi s\xFAper sexy novia",
                r: [1204, 607, 592, 586],
                o: 1,
              },
              {
                id: "CFRA-06N",
                n: "Mi s\xFAper sexy novia",
                r: [1804, 607, 592, 586],
                o: 2,
              },
              {
                id: "CFRA-07",
                n: "Mi novia lo sabe todo",
                r: [2404, 678, 592, 444],
                o: 1,
              },
              {
                id: "CFRA-07N",
                n: "Mi novia lo sabe todo",
                r: [4, 1278, 592, 444],
                o: 2,
              },
              {
                id: "CFRA-08",
                n: "\xBFQuieres ser mi cardio?",
                r: [604, 1342, 592, 315],
                o: 0,
              },
              {
                id: "CFRA-09",
                n: "Mam\xE1 no cri\xF3 a un cobarde",
                r: [1204, 1419, 592, 162],
                o: 1,
              },
              {
                id: "CFRA-09N",
                n: "Mam\xE1 no cri\xF3 a un cobarde",
                r: [1804, 1419, 592, 162],
                o: 2,
              },
              {
                id: "CFRA-10",
                n: "\xD3diame por piedad",
                r: [2404, 1274, 592, 451],
                o: 0,
              },
              {
                id: "CFRA-11",
                n: "Pato con estr\xE9s",
                r: [76, 1804, 448, 592],
                o: 0,
                x: 1,
              },
            ],
            h: 2400,
          },
          {
            t: "Ecuador",
            img: "img/ind-lib2-ecu.webp",
            d: [
              {
                id: "CECU-01",
                n: "Hecho en Ecuador",
                r: [4, 124, 592, 352],
                o: 2,
              },
              {
                id: "CECU-02",
                n: "Ecuador c\xF3ndor",
                r: [604, 95, 592, 410],
                o: 0,
              },
              {
                id: "CECU-03",
                n: "Ecuador \xB7 S\xED se puede",
                r: [1257, 4, 485, 592],
                o: 0,
              },
              {
                id: "CECU-04",
                n: "C\xF3ndor IND Ecuador",
                r: [1804, 110, 592, 380],
                o: 0,
              },
              {
                id: "CECU-05",
                n: "Ecuador Latitud 0\xB0",
                r: [2404, 170, 592, 260],
                o: 2,
              },
              {
                id: "CECU-06",
                n: "Escudo a una l\xEDnea",
                r: [37, 604, 525, 592],
                o: 0,
              },
              {
                id: "CECU-07",
                n: "Campe\xF3n del mundo",
                r: [695, 604, 410, 592],
                o: 1,
              },
              {
                id: "CECU-08",
                n: "Franja Ecuador",
                r: [1204, 808, 592, 184],
                o: 0,
              },
              {
                id: "CECU-09",
                n: "Ecuador cursiva",
                r: [1804, 772, 592, 256],
                o: 1,
              },
              { id: "CECU-10", n: "Sol Inti", r: [2404, 619, 592, 562], o: 0 },
              {
                id: "CECU-11",
                n: "Mapa dorado +593",
                r: [4, 1216, 592, 568],
                o: 0,
              },
              { id: "CECU-12", n: "593", r: [604, 1406, 592, 188], o: 1 },
              { id: "CECU-12N", n: "593", r: [1204, 1406, 592, 188], o: 2 },
              {
                id: "CECU-13",
                n: "Gr\xE1fico andino",
                r: [1887, 1204, 426, 592],
                o: 0,
              },
            ],
            h: 1800,
            x: 1,
          },
          {
            t: "Sabor a casa",
            img: "img/ind-lib2-sab.webp",
            d: [
              {
                id: "CSAB-01",
                n: "Colada morada a domicilio",
                r: [20, 4, 559, 592],
                o: 0,
              },
              {
                id: "CSAB-02",
                n: "Invitaci\xF3n a tomar colada",
                r: [700, 4, 400, 592],
                o: 0,
              },
              {
                id: "CSAB-03",
                n: "Mis manos, guaguas de pan",
                r: [1204, 10, 592, 579],
                o: 0,
              },
              {
                id: "CSAB-04",
                n: "Lunes de rechupete \xB7 encebollado",
                r: [1880, 4, 439, 592],
                o: 1,
              },
              {
                id: "CSAB-05",
                n: "Chulla vida \xB7 es lunes, \xF1a\xF1o",
                r: [2501, 4, 398, 592],
                o: 0,
              },
            ],
            h: 600,
            x: 1,
          },
          {
            t: "Street",
            img: "img/ind-lib2-str.webp",
            d: [
              {
                id: "CSTR-01",
                n: "Semana superada",
                r: [119, 4, 362, 592],
                o: 2,
              },
              { id: "CSTR-02", n: "Solo t\xFA", r: [717, 4, 365, 592], o: 1 },
              {
                id: "CSTR-03",
                n: "Ahora no estoy disponible",
                r: [1294, 4, 411, 592],
                o: 0,
              },
              {
                id: "CSTR-04",
                n: "IND calavera",
                r: [1842, 4, 516, 592],
                o: 1,
              },
              {
                id: "CSTR-04N",
                n: "IND calavera",
                r: [2442, 4, 516, 592],
                o: 2,
              },
              {
                id: "CSTR-05",
                n: "Heavy heart",
                r: [104, 604, 391, 592],
                o: 0,
              },
              {
                id: "CSTR-06",
                n: "Faith over fear",
                r: [708, 604, 383, 592],
                o: 0,
              },
              {
                id: "CSTR-07",
                n: "See beyond the noise",
                r: [1303, 604, 394, 592],
                o: 0,
              },
              {
                id: "CSTR-08",
                n: "Echoes of flight",
                r: [1911, 604, 378, 592],
                o: 0,
              },
              {
                id: "CSTR-09",
                n: "Memento mori",
                r: [2503, 604, 393, 592],
                o: 0,
              },
              { id: "CSTR-10", n: "Last star", r: [108, 1204, 383, 592], o: 0 },
              {
                id: "CSTR-11",
                n: "Royalty in ruin \xB7 rojo",
                r: [703, 1204, 394, 592],
                o: 1,
              },
              {
                id: "CSTR-12",
                n: "IND g\xF3tico",
                r: [1204, 1284, 592, 432],
                o: 1,
              },
              {
                id: "CSTR-12N",
                n: "IND g\xF3tico",
                r: [1804, 1284, 592, 432],
                o: 2,
              },
              {
                id: "CSTR-13",
                n: "You're different \xB7 alien",
                r: [2421, 1204, 557, 592],
                o: 1,
              },
              { id: "CSTR-14", n: "Flame", r: [74, 1804, 451, 592], o: 0 },
            ],
            h: 2400,
          },
          {
            t: "Ilustrados",
            img: "img/ind-lib2-nat.webp",
            d: [
              {
                id: "CNAT-01",
                n: "Le\xF3n dorado",
                r: [72, 4, 456, 592],
                o: 0,
              },
              {
                id: "CNAT-02",
                n: "Le\xF3n rasta",
                r: [623, 4, 553, 592],
                o: 0,
              },
              {
                id: "CNAT-03",
                n: "Perezoso en su rama",
                r: [1204, 113, 592, 374],
                o: 0,
              },
              {
                id: "CNAT-04",
                n: "Tortuga marina azul",
                r: [1804, 62, 592, 476],
                o: 0,
              },
              {
                id: "CNAT-05",
                n: "Manta raya ornamental",
                r: [2404, 73, 592, 454],
                o: 1,
              },
              {
                id: "CNAT-06",
                n: "Cerezas con lazo",
                r: [45, 604, 510, 592],
                o: 0,
              },
              {
                id: "CNAT-07",
                n: "Rosas rojas cruzadas",
                r: [604, 705, 592, 389],
                o: 0,
              },
              {
                id: "CNAT-08",
                n: "Flor de cerezo",
                r: [1204, 625, 592, 549],
                o: 0,
              },
              {
                id: "CNAT-09",
                n: "Flor coraz\xF3n",
                r: [1811, 604, 578, 592],
                o: 0,
              },
              {
                id: "CNAT-10",
                n: "Rama de cerezos",
                r: [2603, 604, 193, 592],
                o: 0,
              },
            ],
            h: 1200,
          },
          {
            t: "Infantil",
            img: "img/ind-lib-inf.webp",
            d: [
              {
                id: "INF-01",
                n: "Arco\xEDris con nube",
                r: [9, 4, 582, 592],
                o: 0,
              },
              {
                id: "INF-02",
                n: "Estrella fugaz",
                r: [604, 165, 592, 270],
                o: 0,
              },
              {
                id: "INF-03",
                n: "Amigos del bosque",
                r: [1311, 4, 377, 592],
                o: 0,
              },
              { id: "INF-04", n: "Casita", r: [1986, 153, 228, 294], o: 0 },
              {
                id: "INF-05",
                n: "Perrito y su casita",
                r: [2586, 195, 228, 209],
                o: 0,
              },
              { id: "INF-06", n: "Nube y sol", r: [186, 796, 228, 208], o: 0 },
              { id: "INF-07", n: "Cohete", r: [794, 740, 211, 320], o: 0 },
              { id: "INF-08", n: "Planeta", r: [1386, 809, 228, 181], o: 0 },
              { id: "INF-09", n: "Astronauta", r: [1986, 751, 228, 297], o: 0 },
              {
                id: "INF-10",
                n: "Luna y estrellas",
                r: [2586, 781, 228, 237],
                o: 0,
              },
            ],
            x: 1,
          },
          {
            t: "Frases",
            img: "img/ind-lib-fra.webp",
            d: [
              { id: "FRA-01", n: "Qu\xE9 pereza", r: [4, 97, 592, 405], o: 1 },
              {
                id: "FRA-02",
                n: "\xA1Vamos que vamos!",
                r: [604, 162, 592, 275],
                o: 0,
              },
              { id: "FRA-03", n: "Stand out", r: [1204, 76, 592, 448], o: 0 },
              {
                id: "FRA-04",
                n: "Toxic queen",
                r: [1804, 172, 592, 256],
                o: 0,
              },
              {
                id: "FRA-05",
                n: "I flirt as a joke",
                r: [2404, 223, 592, 153],
                o: 0,
              },
              {
                id: "FRA-06",
                n: "Don't talk to me \xB7 crazy girlfriend",
                r: [4, 729, 592, 342],
                o: 0,
              },
              {
                id: "FRA-07",
                n: "I love my crazy girlfriend",
                r: [604, 719, 592, 362],
                o: 0,
              },
              { id: "FRA-08", n: "Flame", r: [1274, 604, 451, 592], o: 0 },
              {
                id: "FRA-09",
                n: "You're different \xB7 alien",
                r: [1821, 604, 557, 592],
                o: 1,
              },
              {
                id: "FRA-10",
                n: "Pato con estr\xE9s",
                r: [2476, 604, 448, 592],
                o: 0,
              },
            ],
            x: 1,
          },
          {
            t: "Streetwear",
            img: "img/ind-lib-str.webp",
            d: [
              { id: "STR-01", n: "Heavy heart", r: [104, 4, 391, 592], o: 0 },
              {
                id: "STR-02",
                n: "Faith over fear",
                r: [708, 4, 383, 592],
                o: 0,
              },
              {
                id: "STR-03",
                n: "See beyond the noise",
                r: [1303, 4, 394, 592],
                o: 0,
              },
              {
                id: "STR-04",
                n: "Echoes of flight",
                r: [1911, 4, 378, 592],
                o: 0,
              },
              { id: "STR-05", n: "Memento mori", r: [2503, 4, 393, 592], o: 0 },
              { id: "STR-06", n: "Last star", r: [108, 604, 384, 592], o: 0 },
              {
                id: "STR-07",
                n: "Royalty in ruin \xB7 blanco",
                r: [708, 604, 383, 592],
                o: 0,
              },
              {
                id: "STR-08",
                n: "Royalty in ruin \xB7 rojo",
                r: [1303, 604, 394, 592],
                o: 1,
              },
              {
                id: "STR-09",
                n: "Esqueleto bicolor",
                r: [1929, 604, 342, 592],
                o: 1,
              },
              {
                id: "STR-10",
                n: "C\xEDrculo r\xFAnico",
                r: [2506, 604, 387, 592],
                o: 1,
              },
            ],
            x: 1,
          },
          {
            t: "Ecuador",
            img: "img/ind-lib-ecu.webp",
            d: [
              {
                id: "ECU-01",
                n: "Tortuga de Gal\xE1pagos",
                r: [186, 147, 227, 306],
                o: 0,
              },
              {
                id: "ECU-02",
                n: "C\xF3ndor andino",
                r: [786, 144, 228, 312],
                o: 0,
              },
              {
                id: "ECU-03",
                n: "Cotopaxi con llama",
                r: [1386, 147, 228, 306],
                o: 0,
              },
              { id: "ECU-04", n: "Colibr\xED", r: [1986, 152, 227, 296], o: 0 },
              {
                id: "ECU-05",
                n: "Gr\xE1fico andino",
                r: [2487, 4, 426, 592],
                o: 0,
              },
              {
                id: "ECU-06",
                n: "Lunes de rechupete \xB7 encebollado",
                r: [80, 604, 439, 592],
                o: 1,
              },
              {
                id: "ECU-07",
                n: "C\xF3ndor IND Ecuador",
                r: [604, 710, 592, 380],
                o: 0,
              },
              {
                id: "ECU-08",
                n: "Mapa dorado +593",
                r: [1204, 616, 592, 567],
                o: 0,
              },
              {
                id: "ECU-09",
                n: "Ecuador \xB7 S\xED se puede",
                r: [1857, 604, 485, 592],
                o: 0,
              },
              {
                id: "ECU-10",
                n: "Chulla vida \xB7 es lunes, \xF1a\xF1o",
                r: [2501, 604, 398, 592],
                o: 0,
              },
            ],
            x: 1,
          },
          {
            t: "Mascotas y animales",
            img: "img/ind-lib-ani.webp",
            d: [
              {
                id: "ANI-01",
                n: "Gato dormil\xF3n",
                r: [186, 150, 227, 299],
                o: 0,
              },
              {
                id: "ANI-02",
                n: "Beagle con caf\xE9",
                r: [792, 140, 215, 320],
                o: 0,
              },
              {
                id: "ANI-03",
                n: "Gato con ovillo",
                r: [1387, 140, 226, 320],
                o: 0,
              },
              {
                id: "ANI-04",
                n: "Corgi con pelota",
                r: [1986, 150, 227, 299],
                o: 0,
              },
              {
                id: "ANI-05",
                n: "Gato sobre libros",
                r: [2586, 163, 228, 274],
                o: 0,
              },
              {
                id: "ANI-06",
                n: "Perezoso en su rama",
                r: [4, 713, 592, 374],
                o: 0,
              },
              {
                id: "ANI-07",
                n: "Le\xF3n dorado",
                r: [672, 604, 456, 592],
                o: 0,
              },
              {
                id: "ANI-08",
                n: "Le\xF3n rasta",
                r: [1223, 604, 553, 592],
                o: 0,
              },
              {
                id: "ANI-09",
                n: "Tortuga marina azul",
                r: [1804, 662, 592, 476],
                o: 0,
              },
              {
                id: "ANI-10",
                n: "Manta raya ornamental",
                r: [2404, 673, 592, 454],
                o: 1,
              },
            ],
            x: 1,
          },
          {
            t: "Flores y jard\xEDn",
            img: "img/ind-lib-flo.webp",
            d: [
              { id: "FLO-01", n: "Flor de cerezo", r: [4, 25, 592, 549], o: 0 },
              {
                id: "FLO-02",
                n: "Rama de cerezos",
                r: [803, 4, 193, 592],
                o: 0,
              },
              {
                id: "FLO-03",
                n: "Flor de cinco p\xE9talos",
                r: [1204, 14, 592, 572],
                o: 0,
              },
              {
                id: "FLO-04",
                n: "Flor coraz\xF3n",
                r: [1811, 4, 578, 592],
                o: 0,
              },
              {
                id: "FLO-05",
                n: "Rosas rojas cruzadas",
                r: [2404, 105, 592, 389],
                o: 0,
              },
              {
                id: "FLO-06",
                n: "Cerezas con lazo",
                r: [45, 604, 510, 592],
                o: 0,
              },
              {
                id: "FLO-07",
                n: "Abeja y margarita",
                r: [786, 776, 228, 248],
                o: 0,
              },
              {
                id: "FLO-08",
                n: "Girasol en maceta",
                r: [1388, 739, 223, 321],
                o: 0,
              },
              { id: "FLO-09", n: "Mariposa", r: [1986, 742, 228, 316], o: 0 },
              {
                id: "FLO-10",
                n: "Regadera con flores",
                r: [2586, 760, 228, 280],
                o: 0,
              },
            ],
            x: 1,
          },
          {
            t: "Navidad",
            img: "img/ind-lib-nav.webp",
            d: [
              {
                id: "NAV-01",
                n: "Salchicha con regalo",
                r: [189, 144, 222, 311],
                o: 0,
              },
              {
                id: "NAV-02",
                n: "Gato con regalo",
                r: [789, 150, 222, 299],
                o: 0,
              },
              {
                id: "NAV-03",
                n: "Ping\xFCino con regalo",
                r: [1389, 147, 222, 306],
                o: 0,
              },
              {
                id: "NAV-04",
                n: "Reno con regalo",
                r: [1986, 141, 227, 318],
                o: 0,
              },
              {
                id: "NAV-05",
                n: "Jengibre con regalo",
                r: [2586, 149, 228, 301],
                o: 0,
              },
              {
                id: "NAV-06",
                n: "Golden con regalo",
                r: [187, 747, 226, 306],
                o: 0,
              },
              {
                id: "NAV-07",
                n: "Santa leyendo",
                r: [794, 740, 212, 320],
                o: 0,
              },
              {
                id: "NAV-08",
                n: "Mu\xF1eco de nieve patinando",
                r: [1391, 740, 218, 320],
                o: 0,
              },
              {
                id: "NAV-09",
                n: "Duende con galletas",
                r: [1986, 746, 227, 308],
                o: 0,
              },
              {
                id: "NAV-10",
                n: "Bast\xF3n patinando",
                r: [2587, 740, 226, 320],
                o: 0,
              },
            ],
            x: 1,
          },
          {
            t: "Caf\xE9 y playa",
            img: "img/ind-lib-caf.webp",
            d: [
              {
                id: "CAF-01",
                n: "Caf\xE9 sonriente",
                r: [186, 174, 228, 251],
                o: 0,
              },
              {
                id: "CAF-02",
                n: "Croissant y tostada",
                r: [786, 139, 227, 322],
                o: 0,
              },
              { id: "CAF-03", n: "Monstera", r: [1387, 155, 226, 289], o: 0 },
              { id: "CAF-04", n: "\xC1rbol", r: [1986, 153, 228, 293], o: 0 },
              { id: "CAF-05", n: "Palmera", r: [2586, 172, 228, 256], o: 0 },
              { id: "CAF-06", n: "Sol", r: [186, 777, 228, 246], o: 0 },
              {
                id: "CAF-07",
                n: "Ola y tabla de surf",
                r: [786, 804, 228, 192],
                o: 0,
              },
              {
                id: "CAF-08",
                n: "Cangrejo con gafas",
                r: [1386, 801, 228, 197],
                o: 0,
              },
              {
                id: "CAF-09",
                n: "Tent\xE1culos de pulpo",
                r: [1804, 734, 592, 332],
                o: 1,
              },
              {
                id: "CAF-10",
                n: "Guitarra musical",
                r: [2404, 685, 592, 430],
                o: 0,
              },
            ],
            x: 1,
          },
        ],
        prendas: {
          "hoodie-regular": {
            n: "Hoodie corte regular",
            s: "hoodie",
            card: "Hoodie corte regular",
            d: "Con capucha y bolsillo. Al cuerpo, sin apretar.",
            fam: "adultos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 20,
            bolsillo: !0,
            variants: [
              { id: 43131618558085, option2: "XS", price: 2e3 },
              { id: 43131618590853, option2: "S", price: 2e3 },
              { id: 43131618623621, option2: "M", price: 2e3 },
              { id: 43131618656389, option2: "L", price: 2e3 },
              { id: 43131618689157, option2: "XL", price: 2e3 },
              { id: 43131618721925, option2: "2XL", price: 2200 },
              { id: 43131618754693, option2: "3XL", price: 2200 },
              { id: 43131618787461, option2: "4XL", price: 2200 },
              { id: 43131618820229, option2: "5XL", price: 2200 },
            ],
            views: {
              frente: {
                img: "img/est7-hoodie-regular-frente.webp",
                area: [0.33, 0.27, 0.67, 0.57],
              },
              espalda: {
                img: "img/est7-hoodie-regular-espalda.webp",
                area: [0.33, 0.31, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-hoodie-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-hoodie-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            frenteMax: 22,
            mangaMax: 42,
            cmV: { espalda: 112 },
            espaldaMax: 60,
          },
          hoodie: {
            n: "Hoodie corte oversize",
            s: "hoodie",
            card: "Hoodie corte oversize",
            d: "Con capucha y bolsillo. Suelto, hombro ca\xEDdo.",
            fam: "adultos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 30,
            bolsillo: !0,
            variants: [
              { id: 43131618852997, option2: "XS", price: 3e3 },
              { id: 43131618885765, option2: "S", price: 3e3 },
              { id: 43131618918533, option2: "M", price: 3e3 },
              { id: 43131618951301, option2: "L", price: 3e3 },
              { id: 43131618984069, option2: "XL", price: 3e3 },
              { id: 43131619016837, option2: "2XL", price: 3200 },
              { id: 43131619049605, option2: "3XL", price: 3200 },
              { id: 43131619082373, option2: "4XL", price: 3200 },
              { id: 43131619115141, option2: "5XL", price: 3200 },
            ],
            views: {
              frente: {
                img: "img/est6-hoodie-frente.webp",
                area: [0.29, 0.27, 0.71, 0.72],
              },
              espalda: {
                img: "img/est6-hoodie-espalda.webp",
                area: [0.26, 0.26, 0.74, 0.8],
              },
              derecha: {
                img: "img/est6-hoodie-derecha.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
              izquierda: {
                img: "img/est6-hoodie-izquierda.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
            },
            frenteMax: 22,
            mangaMax: 42,
            cmV: { espalda: 95 },
            espaldaMax: 60,
          },
          "camiseta-normal": {
            n: "Camiseta corte normal",
            s: "camiseta",
            card: "Camiseta corte normal",
            d: "Corte cl\xE1sico, m\xE1s al cuerpo.",
            fam: "adultos",
            tipo: "camiseta",
            tela: "100% algod\xF3n",
            desde: 10,
            bolsillo: !1,
            variants: [
              { id: 43131619737733, option2: "XS", price: 1e3 },
              { id: 43131619770501, option2: "S", price: 1e3 },
              { id: 43131619803269, option2: "M", price: 1e3 },
              { id: 43131619836037, option2: "L", price: 1e3 },
              { id: 43131619868805, option2: "XL", price: 1e3 },
              { id: 43131619901573, option2: "2XL", price: 1200 },
              { id: 43131619934341, option2: "3XL", price: 1200 },
              { id: 43131619967109, option2: "4XL", price: 1200 },
              { id: 43131619999877, option2: "5XL", price: 1200 },
            ],
            views: {
              frente: {
                img: "img/est3-camiseta-normal-frente.webp",
                area: [0.31, 0.26, 0.69, 0.75],
              },
              espalda: {
                img: "img/est3-camiseta-normal-espalda.webp",
                area: [0.3, 0.24, 0.7, 0.78],
              },
              derecha: {
                img: "img/est3-camiseta-normal-derecha.webp",
                area: [0.42, 0.18, 0.62, 0.5],
              },
              izquierda: {
                img: "img/est3-camiseta-normal-izquierda.webp",
                area: [0.38, 0.18, 0.58, 0.5],
              },
            },
            frenteMax: 29,
            mangaMax: 10,
            colors: [
              { name: "Agua marina", hex: "#6DC1E5", jasp: !1 },
              { name: "Celeste", hex: "#5896DF", jasp: !1 },
              { name: "Azul cielo", hex: "#2F64CC", jasp: !1 },
              { name: "Cardenillo", hex: "#017ED8", jasp: !1 },
              { name: "Azul el\xE9ctrico", hex: "#2810F8", jasp: !1 },
              { name: "\xCDndigo", hex: "#19326B", jasp: !1 },
              { name: "Azul rey", hex: "#0A226C", jasp: !1 },
              { name: "Verde agua", hex: "#94FEB6", jasp: !1 },
              { name: "Verde ne\xF3n", hex: "#4AFF00", jasp: !1 },
              { name: "Verde ne\xF3n oscuro", hex: "#36B30F", jasp: !1 },
              { name: "Verde perico", hex: "#14D16A", jasp: !1 },
              { name: "Verde manzana", hex: "#099041", jasp: !1 },
              { name: "Verde militar", hex: "#2B592A", jasp: !1 },
              { name: "Verde botella", hex: "#002A12", jasp: !1 },
              { name: "Azul marino", hex: "#01184C", jasp: !1 },
              { name: "Turquesa", hex: "#06766A", jasp: !1 },
              { name: "Gris cemento", hex: "#88898B", jasp: !1 },
              { name: "Gris jaspeado", hex: "#B6B7B9", jasp: !0 },
              { name: "Blanco", hex: "#FFFFFF", jasp: !1 },
              { name: "Beige claro", hex: "#EFE4D0", jasp: !1 },
              { name: "Lila medio", hex: "#AA7BBF", jasp: !1 },
              { name: "Magenta", hex: "#65025D", jasp: !1 },
              { name: "Mel\xF3n", hex: "#FFEBD8", jasp: !1 },
              { name: "Rosa pastel", hex: "#FBCFE8", jasp: !1 },
              { name: "Coral", hex: "#FF687B", jasp: !1 },
              { name: "Vino", hex: "#780001", jasp: !1 },
              { name: "Rojo", hex: "#FE0000", jasp: !1 },
              { name: "Rosado", hex: "#FDAAD6", jasp: !1 },
              { name: "Fucsia", hex: "#FF195A", jasp: !1 },
              { name: "Ladrillo", hex: "#DB3400", jasp: !1 },
              { name: "Naranja", hex: "#FE5500", jasp: !1 },
              { name: "Amarillo bandera", hex: "#EFEA08", jasp: !1 },
              { name: "Papaya", hex: "#FABC1D", jasp: !1 },
              { name: "Beige oscuro", hex: "#D9C5A5", jasp: !1 },
              { name: "Amarillo ne\xF3n", hex: "#CFFF31", jasp: !1 },
              { name: "Capuchino", hex: "#C4B480", jasp: !1 },
              { name: "Mostaza", hex: "#A2861F", jasp: !1 },
              { name: "Caf\xE9", hex: "#391507", jasp: !1 },
              { name: "Negro", hex: "#000000", jasp: !1 },
              { name: "Gris rat\xF3n", hex: "#383735", jasp: !1 },
            ],
            cmV: { espalda: 109 },
            espaldaMax: 60,
          },
          camiseta: {
            n: "Camiseta corte oversize",
            s: "camiseta",
            card: "Camiseta corte oversize",
            d: "Ancha y larga, manga hasta el codo.",
            fam: "adultos",
            tipo: "camiseta",
            tela: "100% algod\xF3n",
            desde: 15,
            bolsillo: !1,
            variants: [
              { id: 43131620032645, option2: "XS", price: 1500 },
              { id: 43131620065413, option2: "S", price: 1500 },
              { id: 43131620098181, option2: "M", price: 1500 },
              { id: 43131620130949, option2: "L", price: 1500 },
              { id: 43131620163717, option2: "XL", price: 1500 },
              { id: 43131620196485, option2: "2XL", price: 1700 },
              { id: 43131620229253, option2: "3XL", price: 1700 },
              { id: 43131620262021, option2: "4XL", price: 1700 },
              { id: 43131620294789, option2: "5XL", price: 1700 },
            ],
            views: {
              frente: {
                img: "img/est3-camiseta-frente.webp",
                area: [0.3, 0.26, 0.7, 0.75],
              },
              espalda: {
                img: "img/est3-camiseta-espalda.webp",
                area: [0.28, 0.24, 0.72, 0.78],
              },
              derecha: {
                img: "img/est3-camiseta-derecha.webp",
                area: [0.42, 0.18, 0.62, 0.5],
              },
              izquierda: {
                img: "img/est3-camiseta-izquierda.webp",
                area: [0.38, 0.18, 0.58, 0.5],
              },
            },
            frenteMax: 42,
            mangaMax: 10,
            colors: [
              { name: "Agua marina", hex: "#6DC1E5", jasp: !1 },
              { name: "Celeste", hex: "#5896DF", jasp: !1 },
              { name: "Azul cielo", hex: "#2F64CC", jasp: !1 },
              { name: "Cardenillo", hex: "#017ED8", jasp: !1 },
              { name: "Azul el\xE9ctrico", hex: "#2810F8", jasp: !1 },
              { name: "\xCDndigo", hex: "#19326B", jasp: !1 },
              { name: "Azul rey", hex: "#0A226C", jasp: !1 },
              { name: "Verde agua", hex: "#94FEB6", jasp: !1 },
              { name: "Verde ne\xF3n", hex: "#4AFF00", jasp: !1 },
              { name: "Verde ne\xF3n oscuro", hex: "#36B30F", jasp: !1 },
              { name: "Verde perico", hex: "#14D16A", jasp: !1 },
              { name: "Verde manzana", hex: "#099041", jasp: !1 },
              { name: "Verde militar", hex: "#2B592A", jasp: !1 },
              { name: "Verde botella", hex: "#002A12", jasp: !1 },
              { name: "Azul marino", hex: "#01184C", jasp: !1 },
              { name: "Turquesa", hex: "#06766A", jasp: !1 },
              { name: "Gris cemento", hex: "#88898B", jasp: !1 },
              { name: "Gris jaspeado", hex: "#B6B7B9", jasp: !0 },
              { name: "Blanco", hex: "#FFFFFF", jasp: !1 },
              { name: "Beige claro", hex: "#EFE4D0", jasp: !1 },
              { name: "Lila medio", hex: "#AA7BBF", jasp: !1 },
              { name: "Magenta", hex: "#65025D", jasp: !1 },
              { name: "Mel\xF3n", hex: "#FFEBD8", jasp: !1 },
              { name: "Rosa pastel", hex: "#FBCFE8", jasp: !1 },
              { name: "Coral", hex: "#FF687B", jasp: !1 },
              { name: "Vino", hex: "#780001", jasp: !1 },
              { name: "Rojo", hex: "#FE0000", jasp: !1 },
              { name: "Rosado", hex: "#FDAAD6", jasp: !1 },
              { name: "Fucsia", hex: "#FF195A", jasp: !1 },
              { name: "Ladrillo", hex: "#DB3400", jasp: !1 },
              { name: "Naranja", hex: "#FE5500", jasp: !1 },
              { name: "Amarillo bandera", hex: "#EFEA08", jasp: !1 },
              { name: "Papaya", hex: "#FABC1D", jasp: !1 },
              { name: "Beige oscuro", hex: "#D9C5A5", jasp: !1 },
              { name: "Amarillo ne\xF3n", hex: "#CFFF31", jasp: !1 },
              { name: "Capuchino", hex: "#C4B480", jasp: !1 },
              { name: "Mostaza", hex: "#A2861F", jasp: !1 },
              { name: "Caf\xE9", hex: "#391507", jasp: !1 },
              { name: "Negro", hex: "#000000", jasp: !1 },
              { name: "Gris rat\xF3n", hex: "#383735", jasp: !1 },
            ],
            cmV: { espalda: 102 },
            espaldaMax: 60,
          },
          "buzo-regular": {
            n: "Buzo corte normal",
            s: "buzo",
            card: "Buzo corte normal",
            d: "Sin capucha. Al cuerpo, sin apretar.",
            fam: "adultos",
            tipo: "buzo",
            tela: "Fleece algod\xF3n perchado",
            desde: 18,
            bolsillo: !1,
            variants: [
              { id: 43131619147909, option2: "XS", price: 1800 },
              { id: 43131619180677, option2: "S", price: 1800 },
              { id: 43131619213445, option2: "M", price: 1800 },
              { id: 43131619246213, option2: "L", price: 1800 },
              { id: 43131619278981, option2: "XL", price: 1800 },
              { id: 43131619311749, option2: "2XL", price: 2e3 },
              { id: 43131619344517, option2: "3XL", price: 2e3 },
              { id: 43131619377285, option2: "4XL", price: 2e3 },
              { id: 43131619410053, option2: "5XL", price: 2e3 },
            ],
            views: {
              frente: {
                img: "img/est7-buzo-regular-frente.webp",
                area: [0.33, 0.25, 0.67, 0.78],
              },
              espalda: {
                img: "img/est7-buzo-regular-espalda.webp",
                area: [0.33, 0.2, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-buzo-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-buzo-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            frenteMax: 29,
            mangaMax: 40,
            cmV: { espalda: 108 },
            espaldaMax: 60,
          },
          buzo: {
            n: "Buzo corte oversize",
            s: "buzo",
            card: "Buzo corte oversize",
            d: "Sin capucha. Suelto, hombro ca\xEDdo.",
            fam: "adultos",
            tipo: "buzo",
            tela: "Fleece algod\xF3n perchado",
            desde: 28,
            bolsillo: !1,
            variants: [
              { id: 43131619442821, option2: "XS", price: 2800 },
              { id: 43131619475589, option2: "S", price: 2800 },
              { id: 43131619508357, option2: "M", price: 2800 },
              { id: 43131619541125, option2: "L", price: 2800 },
              { id: 43131619573893, option2: "XL", price: 2800 },
              { id: 43131619606661, option2: "2XL", price: 3e3 },
              { id: 43131619639429, option2: "3XL", price: 3e3 },
              { id: 43131619672197, option2: "4XL", price: 3e3 },
              { id: 43131619704965, option2: "5XL", price: 3e3 },
            ],
            views: {
              frente: {
                img: "img/est3-buzo-frente.webp",
                area: [0.29, 0.27, 0.71, 0.78],
              },
              espalda: {
                img: "img/est3-buzo-espalda.webp",
                area: [0.26, 0.26, 0.74, 0.8],
              },
              derecha: {
                img: "img/est3-buzo-derecha.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
              izquierda: {
                img: "img/est3-buzo-izquierda.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
            },
            frenteMax: 42,
            mangaMax: 40,
            cmV: { espalda: 95 },
            espaldaMax: 60,
          },
          "cierre-regular": {
            n: "Hoodie con cierre corte normal",
            s: "hoodie",
            card: "Con cierre corte normal",
            d: "Se abre por delante. Estampa pecho, espalda y mangas.",
            fam: "adultos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 25,
            bolsillo: !0,
            variants: [
              { id: 43131620327557, option2: "XS", price: 2500 },
              { id: 43131620360325, option2: "S", price: 2500 },
              { id: 43131620393093, option2: "M", price: 2500 },
              { id: 43131620425861, option2: "L", price: 2500 },
              { id: 43131620458629, option2: "XL", price: 2500 },
              { id: 43131620491397, option2: "2XL", price: 2700 },
              { id: 43131620524165, option2: "3XL", price: 2700 },
              { id: 43131620556933, option2: "4XL", price: 2700 },
              { id: 43131620589701, option2: "5XL", price: 2700 },
            ],
            views: {
              frente: {
                img: "img/est7-cierre-regular-frente.webp",
                area: [0.53, 0.27, 0.68, 0.5],
              },
              espalda: {
                img: "img/est7-hoodie-regular-espalda.webp",
                area: [0.33, 0.31, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-hoodie-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-hoodie-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            frenteMax: 20,
            mangaMax: 42,
            cierre: !0,
            cmV: { espalda: 112 },
            espaldaMax: 60,
          },
          cierre: {
            n: "Hoodie con cierre corte oversize",
            s: "hoodie",
            card: "Con cierre corte oversize",
            d: "Se abre por delante. Suelto, hombro ca\xEDdo.",
            fam: "adultos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 35,
            bolsillo: !0,
            variants: [
              { id: 43131620622469, option2: "XS", price: 3500 },
              { id: 43131620655237, option2: "S", price: 3500 },
              { id: 43131620688005, option2: "M", price: 3500 },
              { id: 43131620720773, option2: "L", price: 3500 },
              { id: 43131620753541, option2: "XL", price: 3500 },
              { id: 43131620786309, option2: "2XL", price: 3700 },
              { id: 43131620819077, option2: "3XL", price: 3700 },
              { id: 43131620851845, option2: "4XL", price: 3700 },
              { id: 43131620884613, option2: "5XL", price: 3700 },
            ],
            views: {
              frente: {
                img: "img/est7-cierre-frente.webp",
                area: [0.53, 0.27, 0.68, 0.5],
              },
              espalda: {
                img: "img/est6-hoodie-espalda.webp",
                area: [0.26, 0.26, 0.74, 0.8],
              },
              derecha: {
                img: "img/est6-hoodie-derecha.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
              izquierda: {
                img: "img/est6-hoodie-izquierda.webp",
                area: [0.38, 0.27, 0.62, 0.83],
              },
            },
            frenteMax: 20,
            mangaMax: 42,
            cierre: !0,
            cmV: { espalda: 95 },
            espaldaMax: 60,
          },
          "jogger-elastico": {
            n: "Jogger basta con el\xE1stico",
            s: "jogger",
            card: "Basta con el\xE1stico",
            d: "Se recoge en el tobillo.",
            fam: "joggers",
            tipo: "jogger",
            tela: "Fleece algod\xF3n perchado",
            desde: 20,
            bolsillo: !1,
            variants: [
              { id: 43131620917381, option2: "XS", price: 2e3 },
              { id: 43131620950149, option2: "S", price: 2e3 },
              { id: 43131620982917, option2: "M", price: 2e3 },
              { id: 43131621015685, option2: "L", price: 2e3 },
              { id: 43131621048453, option2: "XL", price: 2e3 },
              { id: 43131621081221, option2: "2XL", price: 2200 },
              { id: 43131621113989, option2: "3XL", price: 2200 },
              { id: 43131621146757, option2: "4XL", price: 2200 },
              { id: 43131621179525, option2: "5XL", price: 2200 },
            ],
            views: {
              frente: {
                img: "img/est7-jogger-elastico-frente.webp",
                area: [0.54, 0.24, 0.6799999999999999, 0.9],
              },
              espalda: {
                img: "img/est7-jogger-elastico-espalda.webp",
                area: [0.32, 0.28, 0.46, 0.9],
              },
              derecha: {
                img: "img/est7-jogger-elastico-derecha.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
              izquierda: {
                img: "img/est7-jogger-elastico-izquierda.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
            },
            frenteMax: 42,
            espaldaMax: 42,
            mangaMax: 42,
            cm: 110,
            anchoMax: 15,
            px: 0.11,
          },
          "jogger-recta": {
            n: "Jogger basta recta",
            s: "jogger",
            card: "Basta recta",
            d: "Cae derecho, sin el\xE1stico abajo.",
            fam: "joggers",
            tipo: "jogger",
            tela: "Fleece algod\xF3n perchado",
            desde: 20,
            bolsillo: !1,
            variants: [
              { id: 43131621212293, option2: "XS", price: 2e3 },
              { id: 43131621245061, option2: "S", price: 2e3 },
              { id: 43131621277829, option2: "M", price: 2e3 },
              { id: 43131621310597, option2: "L", price: 2e3 },
              { id: 43131621343365, option2: "XL", price: 2e3 },
              { id: 43131621376133, option2: "2XL", price: 2200 },
              { id: 43131621408901, option2: "3XL", price: 2200 },
              { id: 43131621441669, option2: "4XL", price: 2200 },
              { id: 43131621474437, option2: "5XL", price: 2200 },
            ],
            views: {
              frente: {
                img: "img/est7-jogger-recta-frente.webp",
                area: [0.54, 0.24, 0.69, 0.9],
              },
              espalda: {
                img: "img/est7-jogger-recta-espalda.webp",
                area: [0.31, 0.28, 0.46, 0.9],
              },
              derecha: {
                img: "img/est7-jogger-recta-derecha.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
              izquierda: {
                img: "img/est7-jogger-recta-izquierda.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
            },
            frenteMax: 42,
            espaldaMax: 42,
            mangaMax: 42,
            cm: 110,
            anchoMax: 16,
            px: 0.115,
          },
          "jogger-ancha": {
            n: "Jogger basta ancha",
            s: "jogger",
            card: "Basta ancha",
            d: "Pierna amplia de arriba abajo.",
            fam: "joggers",
            tipo: "jogger",
            tela: "Fleece algod\xF3n perchado",
            desde: 30,
            bolsillo: !1,
            variants: [
              { id: 43131621507205, option2: "XS", price: 3e3 },
              { id: 43131621539973, option2: "S", price: 3e3 },
              { id: 43131621572741, option2: "M", price: 3e3 },
              { id: 43131621605509, option2: "L", price: 3e3 },
              { id: 43131621638277, option2: "XL", price: 3e3 },
              { id: 43131621671045, option2: "2XL", price: 3200 },
              { id: 43131621703813, option2: "3XL", price: 3200 },
              { id: 43131621736581, option2: "4XL", price: 3200 },
              { id: 43131621769349, option2: "5XL", price: 3200 },
            ],
            views: {
              frente: {
                img: "img/est7-jogger-ancha-frente.webp",
                area: [0.54, 0.24, 0.71, 0.9],
              },
              espalda: {
                img: "img/est7-jogger-ancha-espalda.webp",
                area: [0.29, 0.28, 0.46, 0.9],
              },
              derecha: {
                img: "img/est7-jogger-ancha-derecha.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
              izquierda: {
                img: "img/est7-jogger-ancha-izquierda.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
            },
            frenteMax: 42,
            espaldaMax: 42,
            mangaMax: 42,
            cm: 110,
            anchoMax: 19,
            px: 0.125,
          },
          "jogger-oversize": {
            n: "Jogger basta oversize",
            s: "jogger",
            card: "Basta oversize",
            d: "La m\xE1s ancha y suelta.",
            fam: "joggers",
            tipo: "jogger",
            tela: "Fleece algod\xF3n perchado",
            desde: 30,
            bolsillo: !1,
            variants: [
              { id: 43131621802117, option2: "XS", price: 3e3 },
              { id: 43131621834885, option2: "S", price: 3e3 },
              { id: 43131621867653, option2: "M", price: 3e3 },
              { id: 43131621900421, option2: "L", price: 3e3 },
              { id: 43131621933189, option2: "XL", price: 3e3 },
              { id: 43131621965957, option2: "2XL", price: 3200 },
              { id: 43131621998725, option2: "3XL", price: 3200 },
              { id: 43131622031493, option2: "4XL", price: 3200 },
              { id: 43131622064261, option2: "5XL", price: 3200 },
            ],
            views: {
              frente: {
                img: "img/est7-jogger-oversize-frente.webp",
                area: [0.545, 0.24, 0.745, 0.9],
              },
              espalda: {
                img: "img/est7-jogger-oversize-espalda.webp",
                area: [0.255, 0.28, 0.45499999999999996, 0.9],
              },
              derecha: {
                img: "img/est7-jogger-oversize-derecha.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
              izquierda: {
                img: "img/est7-jogger-oversize-izquierda.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
            },
            frenteMax: 42,
            espaldaMax: 42,
            mangaMax: 42,
            cm: 110,
            anchoMax: 24,
            px: 0.145,
          },
          "nino-hoodie": {
            n: "Hoodie de ni\xF1os",
            s: "hoodie",
            card: "Hoodie",
            d: "Con capucha y bolsillo.",
            fam: "ninos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 20,
            bolsillo: !0,
            variants: [
              { id: 43131622097029, option2: "2 a\xF1os", price: 2e3 },
              { id: 43131622129797, option2: "4 a\xF1os", price: 2e3 },
              { id: 43131622162565, option2: "6 a\xF1os", price: 2e3 },
              { id: 43131622195333, option2: "8 a\xF1os", price: 2e3 },
              { id: 43131622228101, option2: "10 a\xF1os", price: 2e3 },
            ],
            views: {
              frente: {
                img: "img/est7-hoodie-regular-frente.webp",
                area: [0.33, 0.27, 0.67, 0.57],
              },
              espalda: {
                img: "img/est7-hoodie-regular-espalda.webp",
                area: [0.33, 0.31, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-hoodie-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-hoodie-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            zona: "hoodie-regular",
            cm: 95,
            frenteMax: 16,
            espaldaMax: 42,
            mangaMax: 28,
            cmV: { espalda: 76 },
          },
          "nino-cierre": {
            n: "Hoodie con cierre de ni\xF1os",
            s: "hoodie",
            card: "Hoodie con cierre",
            d: "Se abre por delante, f\xE1cil de poner.",
            fam: "ninos",
            tipo: "hoodie",
            tela: "Fleece algod\xF3n perchado",
            desde: 25,
            bolsillo: !0,
            variants: [
              { id: 43131622260869, option2: "2 a\xF1os", price: 2500 },
              { id: 43131622293637, option2: "4 a\xF1os", price: 2500 },
              { id: 43131622326405, option2: "6 a\xF1os", price: 2500 },
              { id: 43131622359173, option2: "8 a\xF1os", price: 2500 },
              { id: 43131622391941, option2: "10 a\xF1os", price: 2500 },
            ],
            views: {
              frente: {
                img: "img/est7-cierre-regular-frente.webp",
                area: [0.53, 0.27, 0.68, 0.5],
              },
              espalda: {
                img: "img/est7-hoodie-regular-espalda.webp",
                area: [0.33, 0.31, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-hoodie-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-hoodie-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            zona: "cierre-regular",
            cm: 95,
            frenteMax: 14,
            espaldaMax: 42,
            mangaMax: 28,
            cierre: !0,
            cmV: { espalda: 76 },
          },
          "nino-buzo": {
            n: "Buzo de ni\xF1os",
            s: "buzo",
            card: "Buzo",
            d: "Sin capucha, cuello redondo.",
            fam: "ninos",
            tipo: "buzo",
            tela: "Fleece algod\xF3n perchado",
            desde: 18,
            bolsillo: !1,
            variants: [
              { id: 43131622424709, option2: "2 a\xF1os", price: 1800 },
              { id: 43131622457477, option2: "4 a\xF1os", price: 1800 },
              { id: 43131622490245, option2: "6 a\xF1os", price: 1800 },
              { id: 43131622523013, option2: "8 a\xF1os", price: 1800 },
              { id: 43131622555781, option2: "10 a\xF1os", price: 1800 },
            ],
            views: {
              frente: {
                img: "img/est7-buzo-regular-frente.webp",
                area: [0.33, 0.25, 0.67, 0.78],
              },
              espalda: {
                img: "img/est7-buzo-regular-espalda.webp",
                area: [0.33, 0.2, 0.67, 0.8],
              },
              derecha: {
                img: "img/est7-buzo-regular-derecha.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
              izquierda: {
                img: "img/est7-buzo-regular-izquierda.webp",
                area: [0.41, 0.27, 0.59, 0.83],
              },
            },
            zona: "buzo-regular",
            cm: 95,
            frenteMax: 22,
            espaldaMax: 42,
            mangaMax: 28,
            cmV: { espalda: 74 },
          },
          "nino-camiseta": {
            n: "Camiseta de ni\xF1os",
            s: "camiseta",
            card: "Camiseta",
            d: "Manga corta, corte normal.",
            fam: "ninos",
            tipo: "camiseta",
            tela: "100% algod\xF3n",
            desde: 10,
            bolsillo: !1,
            variants: [
              { id: 43131622588549, option2: "2 a\xF1os", price: 1e3 },
              { id: 43131622621317, option2: "4 a\xF1os", price: 1e3 },
              { id: 43131622654085, option2: "6 a\xF1os", price: 1e3 },
              { id: 43131622686853, option2: "8 a\xF1os", price: 1e3 },
              { id: 43131622719621, option2: "10 a\xF1os", price: 1e3 },
            ],
            views: {
              frente: {
                img: "img/est3-camiseta-normal-frente.webp",
                area: [0.31, 0.26, 0.69, 0.75],
              },
              espalda: {
                img: "img/est3-camiseta-normal-espalda.webp",
                area: [0.3, 0.24, 0.7, 0.78],
              },
              derecha: {
                img: "img/est3-camiseta-normal-derecha.webp",
                area: [0.42, 0.18, 0.62, 0.5],
              },
              izquierda: {
                img: "img/est3-camiseta-normal-izquierda.webp",
                area: [0.38, 0.18, 0.58, 0.5],
              },
            },
            zona: "camiseta-normal",
            cm: 95,
            frenteMax: 22,
            espaldaMax: 42,
            mangaMax: 8,
            colors: [
              { name: "Agua marina", hex: "#6DC1E5", jasp: !1 },
              { name: "Celeste", hex: "#5896DF", jasp: !1 },
              { name: "Azul cielo", hex: "#2F64CC", jasp: !1 },
              { name: "Cardenillo", hex: "#017ED8", jasp: !1 },
              { name: "Azul el\xE9ctrico", hex: "#2810F8", jasp: !1 },
              { name: "\xCDndigo", hex: "#19326B", jasp: !1 },
              { name: "Azul rey", hex: "#0A226C", jasp: !1 },
              { name: "Verde agua", hex: "#94FEB6", jasp: !1 },
              { name: "Verde ne\xF3n", hex: "#4AFF00", jasp: !1 },
              { name: "Verde ne\xF3n oscuro", hex: "#36B30F", jasp: !1 },
              { name: "Verde perico", hex: "#14D16A", jasp: !1 },
              { name: "Verde manzana", hex: "#099041", jasp: !1 },
              { name: "Verde militar", hex: "#2B592A", jasp: !1 },
              { name: "Verde botella", hex: "#002A12", jasp: !1 },
              { name: "Azul marino", hex: "#01184C", jasp: !1 },
              { name: "Turquesa", hex: "#06766A", jasp: !1 },
              { name: "Gris cemento", hex: "#88898B", jasp: !1 },
              { name: "Gris jaspeado", hex: "#B6B7B9", jasp: !0 },
              { name: "Blanco", hex: "#FFFFFF", jasp: !1 },
              { name: "Beige claro", hex: "#EFE4D0", jasp: !1 },
              { name: "Lila medio", hex: "#AA7BBF", jasp: !1 },
              { name: "Magenta", hex: "#65025D", jasp: !1 },
              { name: "Mel\xF3n", hex: "#FFEBD8", jasp: !1 },
              { name: "Rosa pastel", hex: "#FBCFE8", jasp: !1 },
              { name: "Coral", hex: "#FF687B", jasp: !1 },
              { name: "Vino", hex: "#780001", jasp: !1 },
              { name: "Rojo", hex: "#FE0000", jasp: !1 },
              { name: "Rosado", hex: "#FDAAD6", jasp: !1 },
              { name: "Fucsia", hex: "#FF195A", jasp: !1 },
              { name: "Ladrillo", hex: "#DB3400", jasp: !1 },
              { name: "Naranja", hex: "#FE5500", jasp: !1 },
              { name: "Amarillo bandera", hex: "#EFEA08", jasp: !1 },
              { name: "Papaya", hex: "#FABC1D", jasp: !1 },
              { name: "Beige oscuro", hex: "#D9C5A5", jasp: !1 },
              { name: "Amarillo ne\xF3n", hex: "#CFFF31", jasp: !1 },
              { name: "Capuchino", hex: "#C4B480", jasp: !1 },
              { name: "Mostaza", hex: "#A2861F", jasp: !1 },
              { name: "Caf\xE9", hex: "#391507", jasp: !1 },
              { name: "Negro", hex: "#000000", jasp: !1 },
              { name: "Gris rat\xF3n", hex: "#383735", jasp: !1 },
            ],
            cmV: { espalda: 74 },
          },
          "nino-jogger": {
            n: "Jogger de ni\xF1os",
            s: "jogger",
            card: "Jogger",
            d: "Basta con el\xE1stico.",
            fam: "ninos",
            tipo: "jogger",
            tela: "Fleece algod\xF3n perchado",
            desde: 20,
            bolsillo: !1,
            variants: [
              { id: 43131622752389, option2: "2 a\xF1os", price: 2e3 },
              { id: 43131622785157, option2: "4 a\xF1os", price: 2e3 },
              { id: 43131622817925, option2: "6 a\xF1os", price: 2e3 },
              { id: 43131622850693, option2: "8 a\xF1os", price: 2e3 },
              { id: 43131622883461, option2: "10 a\xF1os", price: 2e3 },
            ],
            views: {
              frente: {
                img: "img/est7-jogger-elastico-frente.webp",
                area: [0.54, 0.24, 0.6799999999999999, 0.9],
              },
              espalda: {
                img: "img/est7-jogger-elastico-espalda.webp",
                area: [0.32, 0.28, 0.46, 0.9],
              },
              derecha: {
                img: "img/est7-jogger-elastico-derecha.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
              izquierda: {
                img: "img/est7-jogger-elastico-izquierda.webp",
                area: [0.43, 0.24, 0.57, 0.9],
              },
            },
            zona: "jogger-elastico",
            cm: 78,
            frenteMax: 28,
            espaldaMax: 28,
            mangaMax: 28,
            anchoMax: 10,
            px: 0.11,
          },
        },
        zonas: {
          "hoodie-frente": [
            [
              "bolsillo",
              [
                375, 580, 635, 580, 635, 585, 637, 589, 639, 594, 642, 600, 646,
                608, 650, 617, 655, 628, 661, 640, 668, 654, 674, 667, 680, 680,
                685, 692, 690, 704, 695, 716, 700, 726, 703, 735, 706, 742, 707,
                746, 709, 750, 709, 753, 710, 758, 710, 764, 711, 770, 710, 777,
                710, 784, 709, 790, 708, 796, 706, 801, 704, 807, 702, 812, 700,
                818, 697, 824, 693, 831, 690, 837, 686, 842, 684, 846, 684, 846,
                686, 860, 320, 860, 322, 846, 322, 846, 320, 841, 318, 834, 315,
                826, 312, 818, 310, 810, 308, 803, 306, 797, 305, 790, 303, 784,
                302, 778, 301, 771, 300, 764, 298, 758, 298, 752, 297, 748, 297,
                745, 303, 734, 312, 719, 321, 701, 331, 683, 340, 666, 348, 650,
                356, 633, 363, 617, 369, 603, 374, 592, 376, 585, 377, 582, 376,
                581, 375, 581, 375, 580,
              ],
            ],
            [
              "mangaD",
              [
                194, 342, 199, 343, 217, 356, 226, 367, 261, 389, 277, 406, 286,
                410, 288, 414, 282, 502, 282, 535, 275, 609, 270, 639, 270, 663,
                268, 675, 266, 709, 264, 799, 263, 803, 266, 850, 275, 990, 20,
                990, 20, 342,
              ],
            ],
            [
              "mangaI",
              [
                806, 342, 801, 343, 784, 356, 767, 374, 740, 392, 720, 410, 712,
                413, 710, 416, 715, 483, 715, 515, 721, 573, 725, 627, 729, 653,
                728, 679, 731, 707, 731, 802, 729, 817, 730, 828, 733, 860, 728,
                990, 980, 990, 980, 342,
              ],
            ],
            [
              "cintura",
              [
                280, 843, 283, 844, 294, 843, 303, 849, 307, 850, 316, 846, 327,
                846, 335, 842, 341, 842, 356, 844, 366, 851, 373, 851, 389, 846,
                429, 849, 461, 848, 477, 845, 486, 838, 496, 838, 509, 840, 515,
                847, 519, 848, 550, 849, 571, 843, 594, 844, 621, 850, 639, 852,
                645, 851, 649, 845, 652, 844, 662, 849, 689, 846, 714, 850, 724,
                843, 724, 960, 280, 960,
              ],
            ],
            [
              "punoD",
              [
                134, 895, 139, 900, 150, 904, 159, 898, 168, 898, 175, 895, 180,
                895, 190, 890, 224, 894, 246, 893, 246, 990, 134, 990,
              ],
            ],
            [
              "punoI",
              [
                752, 893, 759, 888, 793, 887, 802, 891, 815, 890, 824, 896, 842,
                901, 850, 904, 855, 903, 866, 895, 866, 990, 752, 990,
              ],
            ],
            [
              "capucha",
              [
                330, 181, 336, 181, 344, 181, 353, 181, 362, 181, 370, 182, 376,
                183, 382, 185, 388, 186, 394, 188, 400, 190, 408, 192, 416, 194,
                424, 196, 432, 198, 440, 200, 447, 202, 453, 203, 459, 204, 465,
                205, 470, 206, 475, 207, 479, 207, 483, 207, 486, 207, 490, 208,
                493, 209, 496, 211, 499, 213, 501, 215, 505, 216, 509, 216, 514,
                216, 519, 215, 525, 214, 530, 212, 536, 210, 541, 208, 547, 205,
                553, 203, 560, 200, 567, 198, 575, 195, 584, 192, 592, 190, 600,
                188, 608, 186, 616, 185, 625, 183, 633, 182, 640, 181, 647, 180,
                655, 180, 662, 180, 668, 180, 672, 180, 720, 120, 660, 5, 340,
                5, 290, 120,
              ],
            ],
            [
              "forro",
              [
                375, 77.1, 375.3, 74.8, 375.5, 71.5, 376, 67.7, 377.1, 63.8,
                379.2, 60.4, 382, 57.4, 385.4, 54.4, 389.6, 51.6, 394.7, 49,
                400.8, 46.7, 408.3, 44.5, 417.1, 42.6, 426.6, 40.9, 436.6, 39.5,
                446.7, 38.3, 456.8, 37.5, 467.4, 37, 478.2, 36.8, 489.1, 36.7,
                500, 36.7, 511, 36.7, 522.3, 36.8, 533.6, 37, 544.6, 37.5, 555,
                38.3, 565.2, 39.5, 575.2, 41, 584.8, 42.8, 593.5, 44.7, 600.8,
                46.7, 606.7, 48.7, 611.4, 51, 615.2, 53.3, 618.2, 55.8, 620.8,
                58.3, 622.9, 61.1, 624.3, 63.9, 625.2, 66.9, 625.6, 69.9, 625.8,
                72.9, 625.8, 76, 625.5, 79.1, 624.8, 82.3, 623.8, 85.4, 622.5,
                88.3, 620.9, 91, 619, 93.4, 616.8, 95.8, 614.2, 98.3, 611.2,
                101.2, 608.1, 104.3, 604.7, 107.5, 600.9, 111, 596.2, 115,
                590.4, 120, 583.1, 126.1, 574.5, 133.2, 565.1, 140.8, 555.7,
                148.6, 546.7, 156.2, 538.4, 165, 530.5, 175.1, 522.5, 184.6,
                514.1, 191.5, 505, 193.8, 494.8, 190, 483.8, 181.6, 472.5,
                170.5, 461.3, 158.9, 450.8, 148.8, 440.7, 139.7, 430.7, 130.4,
                421.1, 121.4, 412.4, 113.1, 405, 106.2, 399, 101, 394.3, 97,
                390.5, 93.8, 387.2, 91.1, 384.2, 88.3, 381.4, 85.5, 379.2, 82.8,
                377.4, 80.5, 376.1, 78.5, 375, 77.1,
              ],
            ],
          ],
          "hoodie-espalda": [
            [
              "mangaI",
              [
                184, 320, 205, 334, 215, 344, 236, 359, 249, 371, 263, 382, 266,
                389, 263, 424, 263, 442, 260, 450, 262, 460, 253, 563, 254, 592,
                252, 603, 252, 620, 249, 658, 245, 675, 248, 694, 245, 744, 245,
                771, 244, 775, 240, 850, 250, 900, 250, 995, 10, 995, 10, 320,
              ],
            ],
            [
              "mangaD",
              [
                815, 325, 784, 352, 762, 370, 735, 399, 732, 405, 732, 446, 736,
                513, 735, 540, 737, 555, 739, 592, 742, 600, 741, 606, 742, 624,
                746, 644, 747, 692, 750, 746, 749, 758, 750, 775, 752, 780, 756,
                850, 748, 995, 990, 995, 990, 325,
              ],
            ],
            [
              "cintura",
              [
                262, 880, 266, 882, 277, 882, 284, 888, 288, 889, 300, 889, 325,
                884, 344, 884, 355, 888, 369, 888, 391, 885, 411, 885, 429, 888,
                440, 888, 460, 885, 497, 884, 509, 886, 559, 885, 585, 890, 613,
                886, 644, 888, 660, 883, 688, 883, 709, 887, 721, 880, 727, 880,
                735, 883, 740, 880, 740, 970, 262, 970,
              ],
            ],
            [
              "punoI",
              [
                100, 901, 115, 904, 124, 909, 158, 911, 182, 910, 192, 903, 200,
                903, 204, 901, 204, 995, 100, 995,
              ],
            ],
            [
              "punoD",
              [
                794, 901, 808, 908, 817, 910, 847, 910, 888, 907, 900, 901, 900,
                995, 794, 995,
              ],
            ],
            [
              "capucha",
              [
                300, 178, 306, 186, 356, 236, 376, 253, 409, 278, 418, 283, 431,
                283, 450, 292, 465, 298, 471, 303, 479, 303, 493, 308, 500, 311,
                523, 303, 531, 303, 539, 297, 566, 284, 578, 284, 584, 281, 623,
                252, 655, 223, 700, 178, 740, 120, 680, 2, 320, 2, 260, 120,
              ],
            ],
          ],
          "hoodie-derecha": [
            [
              "bolsillo",
              [
                316, 546, 321, 544, 334, 550, 355, 553, 355, 553, 357, 558, 357,
                576, 360, 594, 369, 632, 382, 666, 393, 687, 402, 698, 403, 712,
                430, 760, 430, 820, 402, 814, 374, 813, 356, 815, 352, 813, 350,
                807, 338, 801, 320, 800, 312, 802, 280, 802, 280, 546,
              ],
            ],
            [
              "cintura",
              [
                312, 802, 320, 800, 338, 801, 350, 807, 352, 813, 357, 815, 375,
                813, 402, 814, 480, 820, 556, 808, 569, 811, 580, 811, 590, 806,
                609, 806, 616, 801, 625, 800, 633, 795, 652, 796, 690, 796, 690,
                892, 280, 892, 280, 802,
              ],
            ],
            [
              "mangaD",
              [
                412, 312, 417, 310, 426, 301, 434, 296, 477, 275, 488, 271, 511,
                272, 522, 278, 555, 289, 562, 295, 581, 306, 590, 305, 590, 305,
                588, 326, 592, 356, 595, 420, 597, 436, 597, 484, 594, 525, 593,
                577, 590, 609, 586, 638, 578, 673, 578, 680, 576, 687, 569, 722,
                564, 742, 564, 758, 560, 767, 559, 794, 556, 810, 556, 820, 551,
                838, 553, 876, 551, 880, 545, 882, 545, 890, 560, 995, 400, 995,
                415, 890, 416, 882, 408, 864, 402, 846, 401, 832, 403, 818, 399,
                810, 401, 797, 401, 751, 402, 736, 416, 704, 416, 697, 410, 688,
                409, 667, 410, 644, 416, 610, 409, 598, 410, 577, 407, 561, 405,
                536, 405, 503, 407, 475, 408, 339, 410, 316, 412, 312,
              ],
            ],
            [
              "punoD",
              [
                428, 896, 431, 900, 441, 901, 451, 907, 469, 905, 487, 906, 512,
                904, 527, 902, 538, 894, 545, 894, 545, 995, 428, 995,
              ],
            ],
            [
              "capucha",
              [
                376, 210, 374, 206, 374, 203, 378, 195, 381, 193, 396, 187, 403,
                176, 418, 162, 451, 146, 461, 145, 492, 135, 496, 135, 514, 140,
                531, 147, 551, 159, 565, 172, 579, 188, 592, 209, 602, 217, 605,
                222, 617, 248, 618, 253, 616, 260, 617, 264, 622, 272, 700, 290,
                700, 2, 376, 2, 340, 210,
              ],
            ],
          ],
          "buzo-frente": [
            [
              "mangaD",
              [
                181, 295, 185, 299, 206, 311, 218, 323, 236, 334, 243, 342, 262,
                356, 274, 368, 281, 372, 282, 375, 273, 538, 265, 616, 264, 638,
                260, 665, 260, 681, 254, 755, 254, 776, 255, 780, 260, 800, 260,
                840, 270, 870, 270, 990, 10, 990, 10, 295,
              ],
            ],
            [
              "mangaI",
              [
                819, 295, 809, 299, 793, 310, 774, 330, 753, 344, 745, 353, 716,
                374, 714, 378, 717, 439, 720, 471, 720, 488, 724, 500, 723, 522,
                725, 549, 727, 559, 726, 566, 733, 642, 737, 693, 742, 703, 740,
                772, 741, 776, 745, 780, 740, 800, 740, 840, 730, 870, 730, 990,
                990, 990, 990, 295,
              ],
            ],
            [
              "cintura",
              [
                262, 830, 273, 835, 280, 832, 295, 831, 305, 837, 322, 834, 330,
                834, 345, 838, 367, 835, 391, 838, 394, 837, 400, 832, 410, 837,
                435, 834, 443, 834, 461, 837, 503, 834, 524, 837, 534, 837, 547,
                834, 574, 836, 598, 835, 619, 838, 643, 834, 650, 835, 672, 834,
                693, 836, 702, 833, 709, 833, 722, 835, 731, 830, 738, 830, 745,
                940, 255, 940,
              ],
            ],
            [
              "punoD",
              [
                124, 878, 125, 882, 129, 884, 136, 881, 163, 877, 169, 871, 173,
                870, 183, 870, 192, 874, 217, 876, 229, 874, 237, 876, 246, 872,
                246, 990, 124, 990,
              ],
            ],
            [
              "punoI",
              [
                876, 878, 873, 884, 865, 885, 856, 882, 846, 882, 834, 877, 826,
                877, 817, 873, 808, 876, 797, 878, 778, 878, 766, 871, 754, 872,
                754, 990, 876, 990,
              ],
            ],
            [
              "cuello",
              [
                384, 88, 385, 91, 386, 94, 388, 99, 390, 104, 392, 108, 395,
                112, 398, 117, 402, 122, 406, 126, 410, 130, 414, 134, 419, 137,
                424, 140, 430, 143, 435, 146, 441, 148, 446, 151, 452, 153, 459,
                154, 465, 156, 472, 157, 479, 158, 486, 159, 493, 160, 500, 160,
                507, 160, 514, 159, 521, 158, 528, 157, 535, 156, 541, 154, 548,
                153, 554, 151, 559, 148, 565, 146, 570, 143, 576, 140, 581, 137,
                586, 134, 590, 130, 594, 126, 598, 122, 602, 117, 605, 112, 608,
                108, 610, 104, 612, 99, 614, 94, 615, 91, 616, 88, 640, 20, 360,
                20,
              ],
            ],
            [
              "cuerpo",
              [
                420, 103, 425, 104, 431, 105, 439, 107, 447, 108, 455, 109, 463,
                110, 472, 110, 482, 111, 491, 111, 500, 111, 509, 111, 518, 111,
                528, 110, 537, 110, 545, 109, 554, 108, 562, 106, 570, 104, 577,
                103, 580, 103, 580, 105, 576, 108, 571, 111, 566, 115, 560, 118,
                555, 120, 549, 122, 542, 123, 536, 125, 530, 126, 524, 127, 518,
                128, 512, 128, 506, 129, 500, 129, 494, 129, 488, 128, 482, 128,
                476, 127, 470, 126, 464, 125, 458, 123, 451, 122, 445, 120, 440,
                118, 435, 115, 430, 112, 426, 108, 423, 105, 420, 103,
              ],
            ],
          ],
          "buzo-espalda": [
            [
              "mangaI",
              [
                181, 295, 185, 299, 205, 310, 219, 323, 247, 341, 253, 348, 280,
                370, 282, 373, 275, 471, 275, 495, 263, 633, 259, 663, 258, 697,
                253, 754, 253, 775, 255, 780, 260, 800, 260, 840, 270, 870, 270,
                990, 10, 990, 10, 295,
              ],
            ],
            [
              "mangaD",
              [
                819, 295, 794, 312, 774, 333, 745, 353, 738, 361, 724, 372, 719,
                374, 714, 373, 713, 375, 720, 494, 724, 503, 723, 528, 725, 549,
                728, 561, 727, 569, 734, 635, 734, 651, 737, 691, 742, 703, 741,
                773, 745, 780, 740, 800, 740, 840, 730, 870, 730, 990, 990, 990,
                990, 295,
              ],
            ],
            [
              "cintura",
              [
                262, 830, 272, 835, 279, 832, 285, 832, 293, 837, 298, 838, 317,
                835, 333, 835, 342, 838, 357, 838, 375, 834, 390, 837, 398, 837,
                408, 835, 426, 836, 441, 833, 457, 834, 466, 836, 479, 835, 493,
                836, 507, 833, 526, 836, 534, 836, 544, 834, 567, 836, 584, 833,
                594, 833, 620, 837, 636, 835, 650, 836, 658, 833, 670, 833, 685,
                836, 693, 836, 704, 833, 716, 833, 723, 835, 731, 830, 738, 830,
                745, 940, 255, 940,
              ],
            ],
            [
              "punoI",
              [
                124, 878, 128, 875, 140, 875, 165, 870, 176, 870, 182, 874, 189,
                873, 202, 875, 220, 875, 231, 873, 238, 875, 246, 872, 246, 990,
                124, 990,
              ],
            ],
            [
              "punoD",
              [
                876, 878, 874, 883, 869, 885, 847, 881, 814, 870, 794, 872, 764,
                871, 757, 873, 754, 872, 754, 990, 876, 990,
              ],
            ],
            [
              "cuello",
              [
                380, 92, 385, 94, 391, 96, 399, 98, 409, 101, 420, 103, 433,
                105, 449, 107, 466, 108, 483, 110, 500, 110, 517, 110, 534, 108,
                551, 107, 567, 105, 580, 103, 591, 101, 601, 98, 609, 96, 615,
                94, 620, 92, 640, 20, 360, 20,
              ],
            ],
          ],
          "camiseta-frente": [
            [
              "mangaD",
              [
                181, 226, 206, 243, 221, 261, 247, 280, 270, 299, 272, 302, 271,
                392, 267, 471, 267, 497, 265, 517, 265, 537, 267, 542, 255, 548,
                10, 548, 10, 226,
              ],
            ],
            [
              "mangaI",
              [
                819, 226, 811, 228, 793, 241, 777, 258, 746, 282, 726, 302, 724,
                306, 724, 373, 726, 380, 724, 387, 726, 443, 729, 450, 727, 457,
                727, 481, 729, 509, 729, 528, 730, 538, 733, 542, 745, 548, 990,
                548, 990, 226,
              ],
            ],
            [
              "cuello",
              [
                385, 58, 386, 60, 386, 63, 387, 67, 388, 71, 390, 75, 392, 79,
                394, 83, 396, 87, 399, 91, 402, 95, 406, 99, 410, 103, 414, 106,
                419, 110, 425, 113, 431, 116, 438, 119, 445, 122, 452, 124, 460,
                126, 468, 127, 476, 128, 484, 129, 492, 129, 500, 129, 508, 129,
                516, 129, 524, 128, 532, 127, 540, 126, 548, 124, 555, 122, 562,
                119, 569, 116, 575, 113, 581, 110, 586, 106, 590, 103, 594, 99,
                598, 95, 601, 91, 604, 87, 606, 83, 608, 79, 610, 75, 612, 71,
                613, 67, 614, 63, 614, 60, 615, 58, 640, 20, 360, 20,
              ],
            ],
            [
              "cuerpo",
              [
                418, 75, 424, 75, 432, 76, 441, 77, 451, 77, 460, 78, 468, 78,
                476, 79, 484, 79, 492, 79, 500, 79, 508, 79, 516, 79, 524, 79,
                532, 78, 540, 78, 549, 77, 559, 76, 569, 75, 577, 74, 582, 75,
                583, 77, 580, 80, 576, 84, 570, 87, 565, 90, 560, 92, 554, 94,
                548, 96, 542, 98, 535, 99, 528, 100, 521, 101, 514, 102, 507,
                102, 500, 102, 493, 102, 486, 102, 479, 101, 472, 100, 465, 99,
                458, 98, 452, 96, 446, 94, 440, 92, 435, 90, 430, 87, 426, 84,
                423, 80, 420, 77, 418, 75,
              ],
            ],
          ],
          "camiseta-espalda": [
            [
              "mangaI",
              [
                181, 226, 202, 240, 208, 245, 219, 259, 245, 277, 271, 300, 272,
                302, 271, 386, 269, 415, 267, 496, 265, 517, 265, 537, 267, 542,
                255, 548, 10, 548, 10, 226,
              ],
            ],
            [
              "mangaD",
              [
                819, 226, 810, 229, 792, 242, 778, 259, 753, 277, 727, 300, 724,
                304, 724, 373, 726, 380, 724, 387, 724, 408, 726, 442, 729, 450,
                727, 457, 729, 525, 730, 537, 733, 542, 745, 548, 990, 548, 990,
                226,
              ],
            ],
            [
              "cuello",
              [
                380, 60, 385, 62, 391, 64, 399, 67, 409, 70, 420, 72, 433, 74,
                449, 75, 466, 77, 483, 78, 500, 78, 517, 78, 534, 77, 551, 75,
                567, 74, 580, 72, 591, 70, 601, 67, 609, 64, 615, 62, 620, 60,
                640, 20, 360, 20,
              ],
            ],
          ],
          "camiseta-normal-frente": [
            [
              "mangaD",
              [
                231, 140, 228, 143, 227, 148, 234, 160, 240, 179, 252, 205, 265,
                256, 279, 330, 280, 345, 282, 353, 283, 394, 284, 398, 282, 470,
                10, 470, 10, 140,
              ],
            ],
            [
              "mangaI",
              [
                769, 140, 771, 148, 763, 161, 754, 190, 746, 202, 739, 229, 728,
                276, 716, 343, 715, 356, 716, 398, 718, 470, 990, 470, 990, 140,
              ],
            ],
            [
              "cuello",
              [
                382, 64, 383, 67, 384, 72, 385, 78, 386, 83, 388, 88, 390, 92,
                393, 96, 396, 100, 399, 104, 403, 108, 408, 112, 413, 116, 418,
                121, 424, 125, 430, 128, 436, 131, 443, 134, 451, 136, 458, 138,
                465, 140, 472, 141, 479, 142, 486, 143, 493, 143, 500, 143, 507,
                143, 514, 143, 521, 142, 528, 141, 535, 140, 542, 138, 549, 136,
                557, 134, 564, 131, 570, 128, 576, 125, 582, 121, 587, 116, 592,
                112, 597, 108, 601, 104, 604, 100, 607, 96, 610, 92, 612, 88,
                614, 83, 615, 78, 616, 72, 617, 67, 618, 64, 640, 20, 360, 20,
              ],
            ],
            [
              "cuerpo",
              [
                412, 80, 418, 81, 426, 82, 436, 83, 446, 84, 455, 85, 464, 86,
                473, 86, 482, 87, 491, 87, 500, 87, 509, 87, 518, 87, 527, 86,
                536, 86, 545, 85, 555, 84, 565, 82, 575, 81, 583, 80, 588, 80,
                589, 82, 587, 85, 582, 89, 577, 93, 572, 97, 567, 100, 561, 104,
                554, 107, 547, 110, 540, 112, 533, 114, 525, 116, 516, 117, 508,
                118, 500, 118, 492, 118, 484, 117, 475, 116, 467, 114, 460, 112,
                453, 110, 446, 107, 439, 104, 433, 100, 428, 97, 424, 93, 420,
                90, 416, 86, 414, 82, 412, 80,
              ],
            ],
          ],
          "camiseta-normal-espalda": [
            [
              "mangaI",
              [
                231, 140, 228, 142, 227, 146, 241, 187, 253, 217, 266, 267, 269,
                287, 278, 323, 282, 353, 283, 394, 284, 398, 282, 470, 10, 470,
                10, 140,
              ],
            ],
            [
              "mangaD",
              [
                769, 140, 773, 146, 773, 149, 767, 158, 755, 194, 748, 210, 727,
                285, 717, 341, 718, 360, 716, 371, 716, 398, 718, 470, 990, 470,
                990, 140,
              ],
            ],
            [
              "cuello",
              [
                378, 68, 383, 70, 390, 72, 398, 75, 408, 78, 420, 80, 434, 82,
                449, 83, 466, 85, 483, 86, 500, 86, 517, 86, 534, 85, 551, 83,
                566, 82, 580, 80, 592, 78, 602, 75, 610, 72, 617, 70, 622, 68,
                640, 20, 360, 20,
              ],
            ],
          ],
          "buzo-derecha": [
            [
              "cintura",
              [
                312, 793, 318, 796, 335, 796, 340, 797, 346, 801, 352, 809, 355,
                811, 373, 809, 378, 810, 386, 814, 390, 815, 397, 814, 402, 812,
                480, 820, 558, 805, 564, 808, 583, 812, 598, 806, 616, 808, 626,
                802, 638, 800, 646, 795, 652, 794, 658, 796, 664, 793, 700, 793,
                700, 892, 280, 892, 280, 793,
              ],
            ],
            [
              "mangaD",
              [
                418, 290, 430, 280, 444, 272, 452, 266, 503, 245, 514, 243, 527,
                244, 539, 250, 560, 258, 568, 265, 585, 272, 604, 285, 604, 285,
                606, 292, 604, 313, 607, 342, 607, 414, 604, 467, 598, 524, 596,
                575, 590, 617, 581, 673, 562, 753, 561, 786, 556, 825, 553, 837,
                553, 854, 542, 869, 542, 876, 545, 882, 545, 890, 560, 995, 400,
                995, 415, 890, 416, 882, 409, 868, 403, 847, 401, 839, 400, 822,
                404, 795, 401, 765, 402, 740, 407, 718, 416, 693, 412, 677, 408,
                649, 409, 629, 416, 587, 411, 563, 407, 536, 406, 493, 411, 397,
                412, 317, 414, 303, 418, 290,
              ],
            ],
            [
              "punoD",
              [
                428, 896, 432, 899, 444, 899, 456, 903, 474, 904, 509, 903, 530,
                900, 538, 896, 545, 896, 545, 995, 428, 995,
              ],
            ],
            [
              "cuello",
              [
                402, 134, 405, 132, 410, 128, 416, 124, 423, 120, 430, 115, 439,
                110, 449, 104, 460, 99, 470, 93, 480, 88, 489, 83, 497, 79, 506,
                75, 513, 71, 520, 68, 526, 66, 530, 65, 534, 65, 539, 64, 545,
                64, 554, 64, 564, 64, 576, 64, 585, 64, 592, 64, 640, 64, 640,
                10, 360, 10, 360, 136,
              ],
            ],
          ],
          "camiseta-derecha": [
            [
              "mangaD",
              [
                445, 265, 451, 264, 462, 253, 486, 238, 513, 218, 519, 215, 533,
                212, 538, 214, 555, 226, 583, 242, 595, 251, 605, 263, 608, 265,
                608, 265, 607, 270, 610, 288, 610, 300, 616, 339, 618, 364, 619,
                447, 621, 499, 617, 509, 620, 512, 620, 512, 615, 514, 600, 525,
                595, 528, 554, 532, 512, 534, 469, 533, 440, 528, 431, 525, 425,
                518, 418, 512, 418, 512, 416, 499, 419, 469, 420, 429, 422, 408,
                427, 375, 438, 317, 441, 295, 441, 282, 442, 272, 445, 265,
              ],
            ],
            [
              "cuello",
              [
                400, 133, 404, 131, 409, 128, 416, 125, 423, 121, 430, 117, 437,
                113, 445, 108, 454, 103, 462, 98, 470, 93, 478, 88, 487, 83,
                495, 78, 503, 74, 510, 70, 515, 67, 519, 65, 522, 64, 526, 62,
                530, 61, 535, 60, 541, 59, 547, 58, 554, 57, 560, 57, 567, 57,
                575, 57, 583, 57, 589, 57, 594, 57, 640, 57, 640, 5, 360, 5,
                360, 133,
              ],
            ],
          ],
          "camiseta-normal-derecha": [
            [
              "mangaD",
              [
                535, 128, 543, 129, 564, 137, 575, 142, 584, 149, 595, 160, 603,
                172, 608, 183, 613, 191, 619, 210, 620, 218, 618, 226, 622, 238,
                621, 250, 622, 273, 614, 305, 614, 314, 611, 333, 609, 399, 605,
                407, 606, 410, 606, 410, 597, 411, 590, 420, 586, 422, 568, 425,
                534, 428, 501, 428, 472, 426, 467, 423, 463, 418, 458, 414, 450,
                412, 450, 412, 448, 399, 448, 382, 444, 336, 437, 308, 441, 299,
                434, 292, 429, 266, 430, 240, 436, 209, 439, 201, 444, 194, 459,
                163, 472, 148, 484, 141, 502, 133, 523, 127, 531, 127, 535, 128,
              ],
            ],
            [
              "cuello",
              [
                410, 133, 414, 131, 419, 129, 426, 125, 433, 122, 440, 118, 447,
                114, 455, 109, 464, 103, 472, 98, 480, 93, 488, 88, 497, 82,
                505, 77, 513, 72, 520, 68, 526, 65, 531, 63, 536, 61, 540, 59,
                545, 58, 550, 57, 555, 56, 560, 55, 565, 55, 570, 55, 576, 55,
                582, 56, 587, 57, 592, 57, 596, 58, 640, 55, 640, 5, 360, 5,
                360, 131,
              ],
            ],
          ],
          "hoodie-izquierda": [
            [
              "bolsillo",
              [
                684, 546, 678, 544, 665, 551, 645, 553, 645, 553, 642, 561, 642,
                576, 639, 593, 630, 633, 619, 662, 605, 689, 605, 699, 598, 707,
                597, 712, 570, 760, 570, 820, 598, 814, 625, 813, 643, 815, 647,
                814, 650, 807, 659, 801, 665, 800, 679, 800, 688, 802, 720, 802,
                720, 546,
              ],
            ],
            [
              "cintura",
              [
                688, 802, 679, 800, 664, 800, 659, 801, 651, 806, 648, 813, 643,
                815, 625, 813, 598, 814, 520, 820, 444, 808, 431, 811, 419, 811,
                409, 806, 389, 806, 381, 801, 372, 799, 364, 795, 348, 796, 310,
                796, 310, 892, 720, 892, 720, 802,
              ],
            ],
            [
              "mangaI",
              [
                588, 312, 583, 311, 573, 300, 563, 294, 540, 284, 520, 274, 511,
                271, 488, 272, 479, 277, 444, 289, 436, 295, 418, 306, 410, 305,
                410, 305, 411, 325, 406, 365, 404, 419, 402, 436, 402, 483, 406,
                548, 406, 578, 409, 609, 414, 638, 427, 708, 435, 740, 435, 758,
                439, 767, 440, 794, 444, 810, 444, 824, 448, 837, 447, 875, 449,
                879, 455, 882, 455, 890, 440, 995, 600, 995, 585, 890, 584, 882,
                596, 848, 598, 832, 596, 818, 600, 810, 598, 797, 598, 751, 597,
                737, 583, 704, 583, 697, 588, 689, 588, 678, 590, 667, 589, 644,
                583, 610, 590, 598, 589, 577, 592, 562, 594, 536, 594, 503, 592,
                475, 591, 340, 588, 312,
              ],
            ],
            [
              "punoI",
              [
                572, 896, 569, 899, 559, 901, 548, 907, 541, 905, 498, 905, 488,
                904, 471, 900, 461, 894, 455, 894, 455, 995, 572, 995,
              ],
            ],
            [
              "capucha",
              [
                624, 210, 625, 203, 621, 195, 611, 190, 580, 162, 556, 149, 545,
                146, 538, 145, 507, 135, 503, 135, 476, 143, 465, 148, 448, 160,
                435, 171, 420, 189, 402, 215, 389, 241, 382, 249, 381, 253, 383,
                260, 382, 265, 378, 272, 300, 290, 300, 2, 624, 2, 660, 210,
              ],
            ],
          ],
          "buzo-izquierda": [
            [
              "cintura",
              [
                688, 793, 680, 797, 662, 796, 653, 801, 647, 809, 643, 811, 626,
                809, 621, 810, 610, 815, 603, 814, 598, 812, 520, 820, 442, 805,
                427, 810, 416, 812, 401, 806, 383, 808, 370, 799, 363, 799, 357,
                796, 350, 794, 340, 796, 336, 793, 300, 793, 300, 892, 720, 892,
                720, 793,
              ],
            ],
            [
              "mangaI",
              [
                582, 290, 549, 267, 499, 246, 485, 243, 470, 245, 442, 257, 434,
                264, 414, 272, 406, 277, 400, 284, 396, 285, 396, 285, 393, 292,
                395, 314, 392, 341, 392, 413, 395, 467, 401, 523, 403, 575, 409,
                618, 419, 673, 429, 720, 437, 753, 439, 798, 443, 825, 446, 837,
                447, 854, 457, 868, 457, 875, 455, 882, 455, 890, 440, 995, 600,
                995, 585, 890, 584, 882, 586, 875, 596, 849, 598, 838, 599, 822,
                595, 796, 598, 763, 597, 739, 594, 729, 592, 719, 586, 705, 583,
                691, 587, 677, 591, 649, 590, 629, 584, 596, 583, 586, 588, 563,
                593, 528, 593, 492, 588, 397, 587, 317, 585, 305, 585, 293, 582,
                290,
              ],
            ],
            [
              "punoI",
              [
                572, 896, 567, 899, 555, 899, 543, 903, 526, 904, 508, 904, 482,
                902, 469, 900, 461, 896, 455, 896, 455, 995, 572, 995,
              ],
            ],
            [
              "cuello",
              [
                598, 134, 595, 132, 590, 128, 584, 124, 577, 120, 570, 115, 561,
                110, 551, 104, 540, 99, 530, 93, 520, 88, 511, 83, 503, 79, 494,
                75, 487, 71, 480, 68, 474, 66, 470, 65, 466, 65, 461, 64, 455,
                64, 446, 64, 436, 64, 424, 64, 415, 64, 408, 64, 360, 64, 360,
                10, 640, 10, 640, 136,
              ],
            ],
          ],
          "camiseta-izquierda": [
            [
              "mangaI",
              [
                555, 265, 548, 264, 532, 250, 511, 237, 486, 218, 480, 215, 466,
                212, 461, 214, 445, 226, 419, 240, 407, 248, 392, 265, 392, 265,
                389, 288, 389, 301, 384, 333, 381, 364, 378, 499, 382, 509, 380,
                512, 380, 512, 404, 528, 445, 532, 487, 534, 530, 533, 558, 528,
                563, 526, 574, 514, 582, 512, 582, 512, 583, 499, 580, 477, 580,
                450, 577, 408, 569, 358, 562, 322, 558, 295, 558, 282, 555, 265,
              ],
            ],
            [
              "cuello",
              [
                600, 133, 596, 131, 591, 128, 584, 125, 577, 121, 570, 117, 563,
                113, 555, 108, 546, 103, 538, 98, 530, 93, 522, 88, 513, 83,
                505, 78, 497, 74, 490, 70, 485, 67, 481, 65, 478, 64, 474, 62,
                470, 61, 465, 60, 459, 59, 453, 58, 446, 57, 440, 57, 433, 57,
                425, 57, 417, 57, 411, 57, 406, 57, 360, 57, 360, 5, 640, 5,
                640, 133,
              ],
            ],
          ],
          "camiseta-normal-izquierda": [
            [
              "mangaI",
              [
                465, 128, 458, 128, 438, 135, 424, 142, 415, 149, 404, 160, 396,
                172, 393, 181, 386, 191, 380, 210, 379, 219, 381, 226, 381, 236,
                377, 257, 377, 273, 385, 305, 385, 313, 388, 333, 390, 399, 394,
                406, 394, 410, 394, 410, 403, 411, 410, 420, 415, 423, 448, 427,
                466, 428, 496, 428, 523, 426, 528, 424, 536, 416, 546, 412, 550,
                412, 550, 412, 552, 368, 554, 356, 555, 336, 564, 303, 570, 266,
                569, 239, 564, 219, 564, 211, 559, 197, 545, 173, 542, 165, 527,
                149, 515, 141, 497, 133, 474, 127, 469, 126, 465, 128,
              ],
            ],
            [
              "cuello",
              [
                590, 133, 586, 131, 581, 129, 574, 125, 567, 122, 560, 118, 553,
                114, 545, 109, 536, 103, 528, 98, 520, 93, 512, 88, 503, 82,
                495, 77, 487, 72, 480, 68, 474, 65, 469, 63, 464, 61, 460, 59,
                455, 58, 450, 57, 445, 56, 440, 55, 435, 55, 430, 55, 424, 55,
                418, 56, 413, 57, 408, 57, 404, 58, 360, 55, 360, 5, 640, 5,
                640, 131,
              ],
            ],
          ],
          "hoodie-regular-frente": [
            [
              "bolsillo",
              [
                374, 580, 625, 580, 652, 645, 683, 728, 680, 750, 669, 828, 331,
                828, 319, 750, 317, 728, 348, 645,
              ],
            ],
            [
              "mangaD",
              [
                255, 222, 256, 230, 261, 237, 276, 263, 289, 292, 296, 315, 302,
                349, 300, 360, 305, 371, 315, 415, 311, 470, 293, 600, 283, 740,
                270, 850, 270, 1e3, 10, 1e3, 10, 222,
              ],
            ],
            [
              "mangaI",
              [
                745, 222, 720, 266, 706, 300, 700, 325, 693, 367, 684, 401, 685,
                415, 689, 470, 707, 600, 717, 740, 730, 850, 730, 1e3, 990, 1e3,
                990, 222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 301, 828, 312, 830, 335, 830, 363, 833, 394, 831, 468,
                833, 491, 831, 514, 831, 530, 833, 558, 831, 569, 832, 584, 831,
                617, 832, 668, 829, 687, 829, 696, 827, 704, 830, 710, 830, 710,
                925, 290, 925,
              ],
            ],
            [
              "punoD",
              [170, 884, 181, 885, 208, 883, 266, 884, 270, 1e3, 170, 1e3],
            ],
            [
              "punoI",
              [
                734, 884, 788, 883, 808, 884, 816, 886, 823, 884, 830, 884, 830,
                1e3, 730, 1e3,
              ],
            ],
            [
              "capucha",
              [
                330, 181, 335, 181, 343, 181, 351, 182, 361, 182, 370, 183, 380,
                184, 390, 186, 400, 187, 410, 189, 420, 191, 429, 193, 437, 195,
                445, 197, 453, 199, 460, 202, 466, 205, 472, 209, 477, 212, 482,
                215, 488, 217, 494, 217, 500, 216, 506, 215, 513, 213, 520, 211,
                527, 209, 535, 207, 543, 205, 551, 202, 560, 200, 570, 198, 580,
                195, 590, 192, 600, 190, 610, 188, 619, 186, 628, 185, 636, 183,
                643, 182, 650, 181, 656, 181, 660, 180, 664, 181, 668, 181, 670,
                181, 720, 120, 660, 5, 340, 5, 280, 120,
              ],
            ],
            [
              "forro",
              [
                375.4, 72.9, 375.8, 71.2, 376.1, 68.8, 376.8, 66, 378, 63.1,
                380, 60.4, 382.7, 57.9, 385.8, 55.3, 389.6, 52.7, 394.5, 50.2,
                400.8, 47.9, 409, 45.7, 418.8, 43.5, 429.5, 41.5, 440.4, 39.7,
                450.8, 38.3, 460.7, 37.4, 470.5, 36.9, 480.3, 36.7, 490.1, 36.7,
                500, 36.7, 510.1, 36.7, 520.5, 36.7, 530.8, 36.9, 541, 37.4,
                550.8, 38.3, 560.7, 39.7, 570.7, 41.6, 580.3, 43.6, 589.1, 45.8,
                596.7, 47.9, 602.8, 49.9, 607.9, 51.9, 612.1, 54, 615.5, 56.1,
                618.3, 58.3, 620.4, 60.6, 621.7, 62.9, 622.3, 65.3, 622.5, 67.9,
                622.5, 70.8, 622.5, 74.1, 622.3, 77.7, 621.7, 81.5, 620.4, 85.5,
                618.3, 89.6, 615.5, 93.7, 612.1, 97.7, 607.9, 102, 602.8, 106.9,
                596.7, 112.5, 589.1, 119.1, 580.1, 126.4, 570.4, 134.3, 560.5,
                142.5, 550.8, 150.8, 541.6, 160.8, 532.4, 172.7, 523.1, 184,
                513.6, 192.5, 503.8, 195.8, 493.4, 192.5, 482.7, 184.2, 471.8,
                172.9, 461.1, 161.1, 450.8, 150.8, 440.8, 141.9, 430.9, 132.9,
                421.3, 124.1, 412.6, 116, 405, 109.2, 398.7, 103.8, 393.4, 99.6,
                389, 96.1, 385.3, 93, 382.1, 89.6, 379.6, 85.8, 377.9, 81.9,
                376.8, 78.2, 376.1, 75.1, 375.4, 72.9,
              ],
            ],
          ],
          "cierre-regular-frente": [
            [
              "bolsillo",
              [
                374, 580, 625, 580, 652, 645, 683, 728, 680, 750, 669, 828, 331,
                828, 319, 750, 317, 728, 348, 645,
              ],
            ],
            [
              "mangaD",
              [
                255, 222, 256, 230, 277, 264, 290, 296, 301, 340, 303, 367, 308,
                380, 315, 415, 311, 470, 293, 600, 283, 740, 270, 850, 270, 1e3,
                10, 1e3, 10, 222,
              ],
            ],
            [
              "mangaI",
              [
                745, 222, 727, 254, 718, 272, 708, 296, 699, 330, 689, 378, 688,
                385, 685, 397, 684, 408, 685, 415, 689, 470, 707, 600, 717, 740,
                730, 850, 730, 1e3, 990, 1e3, 990, 222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 302, 828, 312, 830, 405, 831, 412, 832, 489, 832, 496,
                831, 503, 832, 586, 832, 593, 831, 644, 831, 669, 829, 687, 829,
                695, 827, 703, 830, 710, 830, 710, 925, 290, 925,
              ],
            ],
            ["punoD", [170, 884, 182, 885, 266, 884, 270, 1e3, 170, 1e3]],
            [
              "punoI",
              [734, 884, 809, 884, 816, 885, 830, 884, 830, 1e3, 730, 1e3],
            ],
            [
              "capucha",
              [
                330, 181, 335, 181, 343, 181, 351, 182, 361, 182, 370, 183, 380,
                184, 390, 186, 400, 187, 410, 189, 420, 191, 429, 193, 437, 195,
                445, 197, 453, 199, 460, 202, 466, 205, 472, 209, 477, 212, 482,
                215, 488, 217, 494, 217, 500, 216, 506, 215, 513, 213, 520, 211,
                527, 209, 535, 207, 543, 205, 551, 202, 560, 200, 570, 198, 580,
                195, 590, 192, 600, 190, 610, 188, 619, 186, 628, 185, 636, 183,
                643, 182, 650, 181, 656, 181, 660, 180, 664, 181, 668, 181, 670,
                181, 720, 120, 660, 5, 340, 5, 280, 120,
              ],
            ],
            [
              "forro",
              [
                375, 72.9, 375.4, 71.2, 375.9, 68.8, 376.6, 66, 377.9, 63.1,
                380, 60.4, 382.7, 57.9, 385.8, 55.3, 389.6, 52.7, 394.5, 50.2,
                400.8, 47.9, 409, 45.7, 418.8, 43.5, 429.5, 41.5, 440.4, 39.7,
                450.8, 38.3, 460.7, 37.4, 470.5, 36.9, 480.3, 36.7, 490.1, 36.7,
                500, 36.7, 510.1, 36.7, 520.5, 36.7, 530.8, 36.9, 541, 37.4,
                550.8, 38.3, 560.7, 39.7, 570.8, 41.6, 580.4, 43.6, 589.2, 45.8,
                596.7, 47.9, 602.5, 49.9, 607.2, 51.9, 610.9, 54, 614, 56.1,
                616.7, 58.3, 618.9, 60.6, 620.5, 62.9, 621.6, 65.3, 622.2, 67.9,
                622.5, 70.8, 622.6, 74.1, 622.4, 77.7, 621.7, 81.5, 620.4, 85.5,
                618.3, 89.6, 615.5, 93.7, 612.1, 97.7, 607.9, 102, 602.8, 106.9,
                596.7, 112.5, 588.8, 119.2, 579.5, 126.8, 569.4, 134.8, 559.6,
                143, 550.8, 150.8, 543.1, 158.6, 535.8, 166.7, 529, 174.5,
                522.9, 181.9, 517.5, 188.3, 513.2, 194.4, 509.8, 200.3, 506.9,
                205.3, 504.1, 208.6, 500.8, 209.6, 497.2, 207.5, 493.6, 202.8,
                489.7, 196.6, 485.5, 189.7, 480.8, 183.3, 475.7, 177.4, 470.3,
                171.2, 464.5, 164.8, 458, 158, 450.8, 150.8, 442.3, 142.7,
                432.5, 133.8, 422.4, 124.7, 413, 116.2, 405, 109.2, 398.7,
                103.8, 393.4, 99.6, 389, 96.1, 385.3, 93, 382.1, 89.6, 379.5,
                85.8, 377.8, 81.9, 376.6, 78.2, 375.7, 75.1, 375, 72.9,
              ],
            ],
          ],
          "hoodie-regular-espalda": [
            [
              "mangaI",
              [
                255, 222, 256, 229, 276, 263, 289, 292, 297, 322, 313, 410, 315,
                415, 311, 470, 293, 600, 283, 740, 270, 850, 270, 1e3, 10, 1e3,
                10, 222,
              ],
            ],
            [
              "mangaD",
              [
                745, 222, 741, 231, 735, 238, 716, 274, 708, 294, 699, 330, 695,
                356, 685, 405, 685, 415, 689, 470, 707, 600, 717, 740, 730, 850,
                730, 1e3, 990, 1e3, 990, 222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 302, 828, 318, 831, 338, 832, 424, 833, 431, 834, 608,
                833, 682, 830, 696, 827, 704, 830, 710, 830, 710, 925, 290, 925,
              ],
            ],
            [
              "punoI",
              [170, 884, 181, 885, 209, 883, 266, 884, 270, 1e3, 170, 1e3],
            ],
            [
              "punoD",
              [734, 884, 792, 883, 816, 885, 830, 884, 830, 1e3, 730, 1e3],
            ],
            [
              "capucha",
              [
                333, 184, 333, 187, 334, 190, 349, 204, 369, 221, 405, 246, 422,
                256, 451, 271, 477, 282, 499, 289, 514, 286, 536, 278, 558, 267,
                574, 258, 609, 235, 633, 216, 661, 192, 667, 184, 740, 120, 680,
                2, 320, 2, 260, 120,
              ],
            ],
          ],
          "hoodie-regular-derecha": [
            [
              "cintura",
              [330, 791, 440, 793, 540, 796, 640, 793, 640, 870, 330, 870],
            ],
            [
              "bolsillo",
              [
                330, 552, 374, 554, 377, 570, 378, 578, 380, 589, 383, 603, 386,
                617, 390, 630, 395, 644, 402, 660, 409, 675, 416, 688, 420, 697,
                411, 740, 405, 790, 330, 790,
              ],
            ],
            [
              "mangaD",
              [
                451, 882, 449, 879, 447, 875, 444, 869, 442, 861, 440, 850, 439,
                835, 438, 816, 438, 795, 437, 773, 437, 750, 436, 726, 436, 700,
                435, 673, 435, 646, 434, 620, 433, 595, 433, 571, 432, 548, 431,
                524, 430, 500, 429, 475, 428, 449, 427, 423, 425, 400, 424, 380,
                423, 365, 421, 354, 419, 346, 418, 338, 417, 330, 416, 321, 416,
                314, 416, 306, 416, 298, 418, 290, 421, 281, 424, 271, 428, 262,
                433, 253, 440, 245, 449, 238, 460, 231, 471, 226, 483, 222, 495,
                221, 507, 223, 519, 227, 532, 233, 543, 240, 552, 247, 559, 254,
                565, 263, 569, 271, 572, 281, 575, 290, 577, 300, 578, 309, 578,
                320, 578, 330, 577, 340, 576, 349, 574, 357, 571, 366, 569, 376,
                567, 390, 565, 408, 564, 429, 563, 452, 561, 476, 560, 500, 558,
                523, 557, 547, 555, 571, 554, 595, 552, 620, 550, 646, 548, 673,
                546, 700, 545, 726, 543, 750, 542, 773, 541, 795, 540, 816, 538,
                835, 537, 850, 535, 861, 532, 869, 530, 875, 528, 879, 526, 882,
                540, 1e3, 440, 1e3,
              ],
            ],
            [
              "punoD",
              [445, 884, 480, 886, 515, 886, 530, 884, 530, 1e3, 445, 1e3],
            ],
            [
              "capucha",
              [
                396, 222, 397, 220, 397, 217, 398, 213, 401, 209, 405, 205, 412,
                201, 420, 196, 430, 191, 440, 187, 450, 183, 459, 180, 468, 177,
                477, 175, 486, 173, 495, 173, 504, 174, 514, 176, 523, 178, 532,
                181, 540, 185, 547, 189, 554, 194, 559, 199, 565, 204, 570, 210,
                575, 216, 579, 222, 583, 228, 587, 234, 590, 240, 592, 246, 594,
                253, 596, 259, 597, 264, 598, 268, 700, 290, 700, 2, 330, 2,
                330, 222,
              ],
            ],
          ],
          "buzo-regular-frente": [
            [
              "mangaD",
              [
                255, 222, 277, 260, 289, 292, 297, 324, 302, 351, 302, 361, 310,
                386, 315, 415, 311, 470, 293, 600, 283, 740, 270, 850, 270, 1e3,
                10, 1e3, 10, 222,
              ],
            ],
            [
              "mangaI",
              [
                745, 222, 736, 232, 729, 246, 724, 254, 713, 277, 706, 296, 698,
                330, 694, 353, 694, 364, 689, 380, 685, 401, 684, 411, 685, 415,
                689, 470, 707, 600, 717, 740, 730, 850, 730, 1e3, 990, 1e3, 990,
                222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 302, 828, 316, 831, 344, 832, 415, 831, 422, 832, 528,
                832, 535, 833, 603, 831, 649, 832, 685, 830, 695, 828, 710, 830,
                710, 925, 290, 925,
              ],
            ],
            [
              "punoD",
              [170, 884, 181, 885, 211, 883, 266, 884, 270, 1e3, 170, 1e3],
            ],
            [
              "punoI",
              [
                734, 884, 776, 883, 811, 884, 817, 885, 830, 884, 830, 1e3, 730,
                1e3,
              ],
            ],
            [
              "cuello",
              [
                392, 150, 393, 153, 395, 158, 397, 164, 399, 170, 402, 175, 405,
                179, 408, 184, 411, 188, 415, 191, 420, 195, 426, 199, 432, 202,
                439, 206, 447, 209, 455, 211, 463, 213, 472, 215, 482, 216, 491,
                217, 500, 217, 509, 217, 518, 216, 528, 215, 537, 213, 545, 211,
                553, 209, 561, 206, 568, 202, 574, 199, 580, 195, 585, 191, 589,
                188, 592, 184, 595, 179, 598, 175, 601, 170, 603, 164, 605, 158,
                607, 153, 608, 150, 630, 100, 370, 100,
              ],
            ],
            [
              "cuerpo",
              [
                417, 148, 419, 150, 421, 154, 423, 158, 426, 161, 430, 165, 434,
                168, 438, 172, 443, 175, 449, 178, 455, 180, 463, 182, 472, 184,
                481, 186, 491, 187, 500, 187, 509, 187, 519, 186, 528, 184, 537,
                182, 545, 180, 551, 178, 557, 175, 562, 172, 566, 168, 570, 165,
                574, 161, 579, 157, 582, 153, 584, 150, 583, 148, 578, 148, 570,
                150, 560, 152, 549, 154, 540, 156, 532, 157, 524, 157, 516, 158,
                508, 158, 500, 158, 492, 158, 484, 158, 476, 157, 468, 157, 460,
                156, 451, 155, 441, 153, 431, 151, 423, 149, 417, 148,
              ],
            ],
          ],
          "buzo-regular-espalda": [
            [
              "mangaI",
              [
                255, 222, 255, 226, 260, 232, 276, 260, 292, 300, 302, 340, 311,
                397, 315, 415, 311, 470, 293, 600, 283, 740, 270, 850, 270, 1e3,
                10, 1e3, 10, 222,
              ],
            ],
            [
              "mangaD",
              [
                745, 222, 737, 231, 720, 262, 714, 275, 710, 290, 704, 303, 698,
                329, 689, 377, 688, 386, 686, 391, 684, 407, 685, 415, 689, 470,
                707, 600, 717, 740, 730, 850, 730, 1e3, 990, 1e3, 990, 222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 303, 829, 321, 832, 344, 833, 627, 833, 684, 831, 692,
                829, 710, 830, 710, 925, 290, 925,
              ],
            ],
            ["punoI", [170, 884, 181, 885, 266, 884, 270, 1e3, 170, 1e3]],
            [
              "punoD",
              [734, 884, 794, 884, 817, 886, 830, 884, 830, 1e3, 730, 1e3],
            ],
            [
              "cuello",
              [
                394, 148, 396, 149, 399, 151, 402, 153, 407, 154, 412, 156, 418,
                157, 425, 159, 433, 160, 441, 161, 450, 162, 459, 163, 469, 163,
                479, 164, 490, 164, 500, 164, 510, 164, 521, 164, 531, 163, 541,
                163, 550, 162, 559, 161, 567, 160, 575, 159, 582, 157, 588, 156,
                593, 154, 598, 153, 601, 151, 604, 149, 606, 148, 630, 100, 370,
                100,
              ],
            ],
          ],
          "buzo-regular-derecha": [
            [
              "cintura",
              [330, 811, 450, 812, 547, 815, 660, 811, 660, 890, 330, 890],
            ],
            [
              "mangaD",
              [
                462, 880, 461, 878, 459, 876, 457, 872, 455, 864, 453, 850, 452,
                827, 451, 796, 451, 762, 451, 729, 450, 700, 449, 677, 449, 656,
                448, 638, 448, 619, 447, 600, 447, 580, 446, 560, 446, 541, 445,
                521, 444, 500, 442, 478, 440, 454, 437, 430, 435, 408, 433, 390,
                431, 376, 430, 366, 429, 357, 428, 349, 427, 340, 426, 330, 426,
                320, 425, 310, 426, 300, 428, 290, 431, 280, 436, 269, 441, 258,
                447, 249, 455, 240, 464, 232, 475, 225, 487, 218, 499, 214, 510,
                212, 521, 214, 532, 218, 542, 225, 552, 232, 560, 240, 566, 249,
                571, 259, 575, 269, 578, 280, 580, 290, 581, 299, 582, 308, 581,
                317, 581, 326, 580, 335, 579, 343, 578, 350, 576, 358, 575, 367,
                573, 380, 571, 396, 569, 414, 566, 434, 564, 457, 562, 480, 560,
                506, 559, 534, 558, 563, 556, 592, 555, 620, 554, 647, 552, 674,
                551, 701, 549, 726, 548, 750, 547, 773, 547, 796, 546, 816, 546,
                835, 545, 850, 543, 861, 541, 868, 539, 874, 537, 877, 536, 880,
                550, 1e3, 450, 1e3,
              ],
            ],
            [
              "punoD",
              [455, 882, 471, 884, 525, 884, 542, 882, 542, 1e3, 455, 1e3],
            ],
            [
              "cuello",
              [
                408, 208, 412, 205, 419, 202, 426, 197, 433, 193, 440, 189, 446,
                186, 452, 183, 457, 180, 463, 177, 468, 174, 473, 171, 478, 169,
                483, 166, 487, 163, 492, 161, 497, 159, 502, 156, 506, 154, 511,
                152, 516, 150, 521, 149, 525, 147, 530, 146, 535, 146, 540, 145,
                546, 145, 553, 145, 560, 145, 566, 145, 570, 145, 570, 90, 400,
                90,
              ],
            ],
          ],
          "jogger-elastico-frente": [
            ["bolsillo", [373, 84, 312, 215, 222, 220, 243, 64, 373, 64]],
            ["bolsillo", [627, 84, 688, 215, 778, 220, 757, 64, 627, 64]],
            [
              "punoD",
              [
                330, 930, 335, 928, 347, 929, 361, 935, 370, 935, 382, 928, 385,
                929, 390, 935, 394, 936, 409, 936, 426, 926, 441, 928, 445, 930,
                445, 1e3, 330, 1e3,
              ],
            ],
            [
              "punoI",
              [
                555, 930, 560, 926, 567, 926, 579, 933, 592, 936, 611, 936, 634,
                933, 642, 930, 650, 929, 658, 926, 665, 926, 670, 930, 670, 1e3,
                555, 1e3,
              ],
            ],
            [
              "pretina",
              [
                342, 76, 364, 82, 381, 84, 397, 83, 439, 87, 486, 89, 561, 87,
                600, 83, 615, 84, 651, 76, 658, 76, 698, 72, 698, 0, 302, 0,
                302, 72,
              ],
            ],
          ],
          "jogger-elastico-espalda": [
            [
              "bolsillo",
              [
                545, 118, 668, 118, 668, 233, 660, 249, 644, 255, 569, 255, 553,
                249, 545, 233,
              ],
            ],
            [
              "punoI",
              [
                330, 930, 336, 928, 368, 935, 381, 935, 386, 929, 390, 928, 425,
                927, 433, 930, 445, 930, 445, 1e3, 330, 1e3,
              ],
            ],
            [
              "punoD",
              [
                555, 930, 560, 926, 565, 926, 583, 934, 600, 936, 633, 934, 642,
                929, 658, 927, 665, 927, 670, 930, 670, 1e3, 555, 1e3,
              ],
            ],
            [
              "pretina",
              [
                342, 73, 347, 75, 429, 76, 436, 77, 468, 77, 476, 75, 564, 75,
                571, 74, 651, 75, 658, 73, 698, 69, 698, 0, 302, 0, 302, 69,
              ],
            ],
          ],
          "jogger-elastico-derecha": [
            [
              "bolsillo",
              [437, 60, 437, 75, 455, 135, 485, 210, 492, 210, 492, 60],
            ],
            [
              "punoD",
              [
                440, 930, 447, 926, 452, 926, 460, 930, 466, 930, 473, 927, 482,
                926, 489, 927, 527, 926, 535, 928, 555, 926, 562, 930, 562, 1e3,
                440, 1e3,
              ],
            ],
            [
              "pretina",
              [
                412, 72, 425, 74, 444, 70, 465, 69, 568, 71, 581, 70, 585, 68,
                625, 68, 625, 0, 372, 0, 372, 72,
              ],
            ],
          ],
          "jogger-recta-frente": [
            ["bolsillo", [371, 84, 314, 212, 224, 217, 241, 64, 371, 64]],
            ["bolsillo", [629, 84, 686, 212, 776, 217, 759, 64, 629, 64]],
            [
              "pretina",
              [
                342, 76, 364, 82, 394, 85, 405, 84, 419, 86, 443, 87, 451, 89,
                463, 88, 506, 89, 536, 87, 562, 87, 600, 83, 614, 84, 650, 76,
                658, 76, 698, 72, 698, 0, 302, 0, 302, 72,
              ],
            ],
          ],
          "jogger-recta-espalda": [
            [
              "bolsillo",
              [
                546, 124, 669, 124, 669, 236, 661, 252, 645, 258, 570, 258, 554,
                252, 546, 236,
              ],
            ],
            [
              "pretina",
              [
                342, 72, 346, 73, 392, 73, 399, 74, 425, 73, 593, 74, 600, 73,
                655, 73, 658, 72, 698, 68, 698, 0, 302, 0, 302, 68,
              ],
            ],
          ],
          "jogger-recta-derecha": [
            [
              "bolsillo",
              [450, 60, 450, 75, 470, 130, 508, 208, 510, 208, 510, 60],
            ],
            [
              "pretina",
              [
                402, 71, 407, 71, 415, 74, 429, 72, 472, 70, 498, 71, 573, 70,
                581, 72, 585, 69, 625, 69, 625, 0, 362, 0, 362, 71,
              ],
            ],
          ],
          "jogger-ancha-frente": [
            ["bolsillo", [362, 80, 315, 190, 225, 195, 232, 60, 362, 60]],
            ["bolsillo", [638, 80, 685, 190, 775, 195, 768, 60, 638, 60]],
            [
              "pretina",
              [
                338, 68, 341, 65, 347, 65, 408, 73, 447, 76, 522, 77, 560, 75,
                571, 73, 623, 69, 657, 64, 661, 64, 662, 68, 702, 64, 702, 0,
                298, 0, 298, 64,
              ],
            ],
          ],
          "jogger-ancha-espalda": [
            [
              "bolsillo",
              [
                544, 115, 658, 115, 658, 210, 650, 226, 634, 232, 568, 232, 552,
                226, 544, 210,
              ],
            ],
            [
              "pretina",
              [
                342, 70, 350, 68, 438, 69, 497, 71, 594, 68, 651, 68, 658, 70,
                698, 66, 698, 0, 302, 0, 302, 66,
              ],
            ],
          ],
          "jogger-ancha-derecha": [
            [
              "bolsillo",
              [438, 58, 438, 76, 460, 130, 490, 190, 496, 190, 496, 58],
            ],
            [
              "pretina",
              [
                408, 68, 409, 70, 412, 71, 422, 68, 457, 65, 491, 66, 556, 65,
                565, 67, 572, 66, 612, 66, 612, 0, 368, 0, 368, 68,
              ],
            ],
          ],
          "jogger-oversize-frente": [
            ["bolsillo", [362, 86, 292, 240, 202, 245, 232, 66, 362, 66]],
            ["bolsillo", [638, 86, 708, 240, 798, 245, 768, 66, 638, 66]],
            [
              "pretina",
              [
                336, 75, 379, 83, 400, 85, 417, 85, 432, 88, 472, 87, 498, 90,
                510, 90, 525, 87, 554, 88, 569, 85, 583, 84, 594, 85, 622, 81,
                634, 78, 645, 77, 652, 76, 664, 75, 704, 71, 704, 0, 296, 0,
                296, 71,
              ],
            ],
          ],
          "jogger-oversize-espalda": [
            [
              "bolsillo",
              [
                543, 131, 680, 131, 680, 255, 672, 271, 656, 277, 567, 277, 551,
                271, 543, 255,
              ],
            ],
            [
              "pretina",
              [
                342, 72, 361, 74, 433, 75, 477, 77, 511, 77, 542, 75, 640, 74,
                658, 72, 698, 68, 698, 0, 302, 0, 302, 68,
              ],
            ],
          ],
          "jogger-oversize-derecha": [
            [
              "bolsillo",
              [404, 70, 404, 86, 430, 150, 470, 216, 474, 216, 474, 70],
            ],
            [
              "pretina",
              [
                374, 78, 389, 79, 403, 77, 428, 78, 479, 75, 555, 76, 566, 78,
                569, 77, 572, 73, 612, 73, 612, 0, 334, 0, 334, 78,
              ],
            ],
          ],
          "hoodie-regular-izquierda": [
            [
              "cintura",
              [670, 791, 560, 793, 460, 796, 360, 793, 360, 870, 670, 870],
            ],
            [
              "bolsillo",
              [
                670, 552, 626, 554, 623, 570, 622, 578, 620, 589, 617, 603, 614,
                617, 610, 630, 605, 644, 598, 660, 591, 675, 584, 688, 580, 697,
                589, 740, 595, 790, 670, 790,
              ],
            ],
            [
              "mangaI",
              [
                549, 882, 551, 879, 553, 875, 556, 869, 558, 861, 560, 850, 561,
                835, 562, 816, 562, 795, 563, 773, 563, 750, 564, 726, 564, 700,
                565, 673, 565, 646, 566, 620, 567, 595, 567, 571, 568, 548, 569,
                524, 570, 500, 571, 475, 572, 449, 573, 423, 575, 400, 576, 380,
                577, 365, 579, 354, 581, 346, 582, 338, 583, 330, 584, 321, 584,
                314, 584, 306, 584, 298, 582, 290, 579, 281, 576, 271, 572, 262,
                567, 253, 560, 245, 551, 238, 540, 231, 529, 226, 517, 222, 505,
                221, 493, 223, 481, 227, 468, 233, 457, 240, 448, 247, 441, 254,
                435, 263, 431, 271, 428, 281, 425, 290, 423, 300, 422, 309, 422,
                320, 422, 330, 423, 340, 424, 349, 426, 357, 429, 366, 431, 376,
                433, 390, 435, 408, 436, 429, 437, 452, 439, 476, 440, 500, 442,
                523, 443, 547, 445, 571, 446, 595, 448, 620, 450, 646, 452, 673,
                454, 700, 455, 726, 457, 750, 458, 773, 459, 795, 460, 816, 462,
                835, 463, 850, 465, 861, 468, 869, 470, 875, 472, 879, 474, 882,
                460, 1e3, 560, 1e3,
              ],
            ],
            [
              "punoI",
              [555, 884, 517, 886, 484, 886, 470, 884, 470, 1e3, 555, 1e3],
            ],
            [
              "capucha",
              [
                604, 222, 603, 220, 603, 217, 602, 213, 599, 209, 595, 205, 588,
                201, 580, 196, 570, 191, 560, 187, 550, 183, 541, 180, 532, 177,
                523, 175, 514, 173, 505, 173, 496, 174, 486, 176, 477, 178, 468,
                181, 460, 185, 453, 189, 446, 194, 441, 199, 435, 204, 430, 210,
                425, 216, 421, 222, 417, 228, 413, 234, 410, 240, 408, 246, 406,
                253, 404, 259, 403, 264, 402, 268, 300, 290, 300, 2, 670, 2,
                670, 222,
              ],
            ],
          ],
          "buzo-regular-izquierda": [
            [
              "cintura",
              [670, 811, 550, 812, 453, 815, 340, 811, 340, 890, 670, 890],
            ],
            [
              "mangaI",
              [
                538, 880, 539, 878, 541, 876, 543, 872, 545, 864, 547, 850, 548,
                827, 549, 796, 549, 762, 549, 729, 550, 700, 551, 677, 551, 656,
                552, 638, 552, 619, 553, 600, 553, 580, 554, 560, 554, 541, 555,
                521, 556, 500, 558, 478, 560, 454, 563, 430, 565, 408, 567, 390,
                569, 376, 570, 366, 571, 357, 572, 349, 573, 340, 574, 330, 574,
                320, 575, 310, 574, 300, 572, 290, 569, 280, 564, 269, 559, 258,
                553, 249, 545, 240, 536, 232, 525, 225, 513, 218, 501, 214, 490,
                212, 479, 214, 468, 218, 458, 225, 448, 232, 440, 240, 434, 249,
                429, 259, 425, 269, 422, 280, 420, 290, 419, 299, 418, 308, 419,
                317, 419, 326, 420, 335, 421, 343, 422, 350, 424, 358, 425, 367,
                427, 380, 429, 396, 431, 414, 434, 434, 436, 457, 438, 480, 440,
                506, 441, 534, 442, 563, 444, 592, 445, 620, 446, 647, 448, 674,
                449, 701, 451, 726, 452, 750, 453, 773, 453, 796, 454, 816, 454,
                835, 455, 850, 457, 861, 459, 868, 461, 874, 463, 877, 464, 880,
                450, 1e3, 550, 1e3,
              ],
            ],
            [
              "punoI",
              [545, 882, 528, 884, 473, 884, 458, 882, 458, 1e3, 545, 1e3],
            ],
            [
              "cuello",
              [
                592, 208, 588, 205, 581, 202, 574, 197, 567, 193, 560, 189, 554,
                186, 548, 183, 543, 180, 537, 177, 532, 174, 527, 171, 522, 169,
                517, 166, 513, 163, 508, 161, 503, 159, 498, 156, 494, 154, 489,
                152, 484, 150, 479, 149, 475, 147, 470, 146, 465, 146, 460, 145,
                454, 145, 447, 145, 440, 145, 434, 145, 430, 145, 430, 90, 600,
                90,
              ],
            ],
          ],
          "jogger-elastico-izquierda": [
            [
              "bolsillo",
              [563, 60, 563, 75, 545, 135, 515, 210, 508, 210, 508, 60],
            ],
            [
              "punoI",
              [
                560, 930, 554, 926, 547, 926, 537, 929, 527, 925, 511, 927, 471,
                926, 463, 928, 444, 927, 438, 930, 438, 1e3, 560, 1e3,
              ],
            ],
            [
              "pretina",
              [
                588, 72, 574, 74, 555, 70, 534, 69, 431, 71, 419, 70, 415, 68,
                375, 68, 375, 0, 628, 0, 628, 72,
              ],
            ],
          ],
          "jogger-recta-izquierda": [
            [
              "bolsillo",
              [550, 60, 550, 75, 530, 130, 492, 208, 490, 208, 490, 60],
            ],
            [
              "pretina",
              [
                598, 71, 592, 71, 584, 74, 570, 72, 527, 70, 501, 71, 426, 70,
                418, 72, 415, 69, 375, 69, 375, 0, 638, 0, 638, 71,
              ],
            ],
          ],
          "jogger-ancha-izquierda": [
            [
              "bolsillo",
              [562, 58, 562, 76, 540, 130, 510, 190, 504, 190, 504, 58],
            ],
            [
              "pretina",
              [
                592, 68, 590, 70, 587, 71, 577, 68, 542, 65, 508, 66, 443, 65,
                434, 67, 428, 66, 388, 66, 388, 0, 632, 0, 632, 68,
              ],
            ],
          ],
          "jogger-oversize-izquierda": [
            [
              "bolsillo",
              [596, 70, 596, 86, 570, 150, 530, 216, 526, 216, 526, 70],
            ],
            [
              "pretina",
              [
                626, 78, 617, 79, 596, 77, 571, 78, 522, 75, 443, 76, 433, 78,
                430, 77, 428, 73, 388, 73, 388, 0, 666, 0, 666, 78,
              ],
            ],
          ],
          "cierre-frente": [
            [
              "bolsillo",
              [
                375, 580, 635, 580, 635, 585, 637, 589, 639, 594, 642, 600, 646,
                608, 650, 617, 655, 628, 661, 640, 668, 654, 674, 667, 680, 680,
                685, 692, 690, 704, 695, 716, 700, 726, 703, 735, 706, 742, 707,
                746, 709, 750, 709, 753, 710, 758, 710, 764, 711, 770, 710, 777,
                710, 784, 709, 790, 708, 796, 706, 801, 704, 807, 702, 812, 700,
                818, 697, 824, 693, 831, 690, 837, 686, 842, 684, 846, 684, 846,
                686, 860, 320, 860, 322, 846, 322, 846, 320, 841, 318, 834, 315,
                826, 312, 818, 310, 810, 308, 803, 306, 797, 305, 790, 303, 784,
                302, 778, 301, 771, 300, 764, 298, 758, 298, 752, 297, 748, 297,
                745, 303, 734, 312, 719, 321, 701, 331, 683, 340, 666, 348, 650,
                356, 633, 363, 617, 369, 603, 374, 592, 376, 585, 377, 582, 376,
                581, 375, 581, 375, 580,
              ],
            ],
            [
              "mangaD",
              [
                194, 342, 199, 343, 217, 356, 226, 367, 261, 389, 277, 406, 286,
                410, 288, 414, 282, 502, 282, 535, 275, 609, 270, 639, 270, 663,
                268, 675, 266, 709, 264, 799, 263, 803, 266, 850, 275, 990, 20,
                990, 20, 342,
              ],
            ],
            [
              "mangaI",
              [
                806, 342, 801, 343, 784, 356, 767, 374, 740, 392, 720, 410, 712,
                413, 710, 416, 715, 483, 715, 515, 721, 573, 725, 627, 729, 653,
                728, 679, 731, 707, 731, 802, 729, 817, 730, 828, 733, 860, 728,
                990, 980, 990, 980, 342,
              ],
            ],
            [
              "cintura",
              [
                280, 843, 283, 844, 294, 843, 303, 849, 307, 850, 316, 846, 327,
                846, 335, 842, 341, 842, 356, 844, 366, 851, 373, 851, 389, 846,
                429, 849, 461, 848, 477, 845, 486, 838, 496, 838, 509, 840, 515,
                847, 519, 848, 550, 849, 571, 843, 594, 844, 621, 850, 639, 852,
                645, 851, 649, 845, 652, 844, 662, 849, 689, 846, 714, 850, 724,
                843, 724, 960, 280, 960,
              ],
            ],
            [
              "punoD",
              [
                134, 895, 139, 900, 150, 904, 159, 898, 168, 898, 175, 895, 180,
                895, 190, 890, 224, 894, 246, 893, 246, 990, 134, 990,
              ],
            ],
            [
              "punoI",
              [
                752, 893, 759, 888, 793, 887, 802, 891, 815, 890, 824, 896, 842,
                901, 850, 904, 855, 903, 866, 895, 866, 990, 752, 990,
              ],
            ],
            [
              "capucha",
              [
                330, 181, 336, 181, 344, 181, 353, 181, 362, 181, 370, 182, 376,
                183, 382, 185, 388, 186, 394, 188, 400, 190, 408, 192, 416, 194,
                424, 196, 432, 198, 440, 200, 447, 202, 453, 203, 459, 204, 465,
                205, 470, 206, 475, 207, 479, 207, 483, 207, 486, 207, 490, 208,
                493, 209, 496, 211, 499, 213, 501, 215, 505, 216, 509, 216, 514,
                216, 519, 215, 525, 214, 530, 212, 536, 210, 541, 208, 547, 205,
                553, 203, 560, 200, 567, 198, 575, 195, 584, 192, 592, 190, 600,
                188, 608, 186, 616, 185, 625, 183, 633, 182, 640, 181, 647, 180,
                655, 180, 662, 180, 668, 180, 672, 180, 720, 120, 660, 5, 340,
                5, 290, 120,
              ],
            ],
            [
              "forro",
              [
                375, 72.9, 375.4, 70.8, 375.9, 67.9, 376.6, 64.5, 377.9, 61.1,
                380, 58.3, 382.7, 56.1, 385.8, 54.2, 389.6, 52.5, 394.5, 50.9,
                400.8, 49.2, 409, 47.3, 418.8, 45.5, 429.5, 43.6, 440.4, 42.1,
                450.8, 40.8, 460.7, 40, 470.5, 39.5, 480.3, 39.3, 490.1, 39.2,
                500, 39.2, 510.1, 39.2, 520.5, 39.3, 530.8, 39.6, 541, 40.1,
                550.8, 40.8, 560.7, 41.9, 570.6, 43.1, 580.2, 44.6, 589, 46.2,
                596.7, 47.9, 603, 49.8, 608.3, 51.8, 612.8, 54, 616.5, 56.2,
                619.6, 58.3, 621.9, 60.3, 623.4, 62.2, 624.3, 64.1, 624.8, 66.3,
                625, 68.8, 625.2, 71.5, 625.1, 74.6, 624.7, 77.9, 623.6, 81.5,
                621.7, 85.4, 619.1, 89.6, 616, 94.1, 612.1, 98.9, 607.1, 104.3,
                600.8, 110.4, 592.5, 117.6, 582.4, 125.6, 571.5, 134.1, 560.6,
                142.7, 550.8, 150.8, 542, 159.1, 533.4, 167.8, 525.3, 176.2,
                517.9, 183.3, 511.2, 188.3, 506, 191.3, 501.9, 192.8, 498.3,
                192.8, 494.3, 191.3, 489.2, 188.3, 482.7, 183.3, 475.4, 176.2,
                467.5, 167.9, 459.2, 159.2, 450.8, 150.8, 441.8, 142.5, 431.9,
                133.6, 422, 124.7, 412.8, 116.4, 405, 109.2, 398.7, 103.1,
                393.4, 97.8, 389, 93.2, 385.3, 89.2, 382.1, 85.4, 379.5, 82,
                377.8, 79, 376.6, 76.5, 375.7, 74.4, 375, 72.9,
              ],
            ],
          ],
          "cierre-espalda": [
            [
              "mangaI",
              [
                184, 320, 205, 334, 215, 344, 236, 359, 249, 371, 263, 382, 266,
                389, 263, 424, 263, 442, 260, 450, 262, 460, 253, 563, 254, 592,
                252, 603, 252, 620, 249, 658, 245, 675, 248, 694, 245, 744, 245,
                771, 244, 775, 240, 850, 250, 900, 250, 995, 10, 995, 10, 320,
              ],
            ],
            [
              "mangaD",
              [
                815, 325, 784, 352, 762, 370, 735, 399, 732, 405, 732, 446, 736,
                513, 735, 540, 737, 555, 739, 592, 742, 600, 741, 606, 742, 624,
                746, 644, 747, 692, 750, 746, 749, 758, 750, 775, 752, 780, 756,
                850, 748, 995, 990, 995, 990, 325,
              ],
            ],
            [
              "cintura",
              [
                262, 880, 266, 882, 277, 882, 284, 888, 288, 889, 300, 889, 325,
                884, 344, 884, 355, 888, 369, 888, 391, 885, 411, 885, 429, 888,
                440, 888, 460, 885, 497, 884, 509, 886, 559, 885, 585, 890, 613,
                886, 644, 888, 660, 883, 688, 883, 709, 887, 721, 880, 727, 880,
                735, 883, 740, 880, 740, 970, 262, 970,
              ],
            ],
            [
              "punoI",
              [
                100, 901, 115, 904, 124, 909, 158, 911, 182, 910, 192, 903, 200,
                903, 204, 901, 204, 995, 100, 995,
              ],
            ],
            [
              "punoD",
              [
                794, 901, 808, 908, 817, 910, 847, 910, 888, 907, 900, 901, 900,
                995, 794, 995,
              ],
            ],
            [
              "capucha",
              [
                300, 178, 306, 186, 356, 236, 376, 253, 409, 278, 418, 283, 431,
                283, 450, 292, 465, 298, 471, 303, 479, 303, 493, 308, 500, 311,
                523, 303, 531, 303, 539, 297, 566, 284, 578, 284, 584, 281, 623,
                252, 655, 223, 700, 178, 740, 120, 680, 2, 320, 2, 260, 120,
              ],
            ],
          ],
          "cierre-regular-espalda": [
            [
              "mangaI",
              [
                255, 222, 256, 229, 276, 263, 289, 292, 297, 322, 313, 410, 315,
                415, 311, 470, 293, 600, 283, 740, 270, 850, 270, 1e3, 10, 1e3,
                10, 222,
              ],
            ],
            [
              "mangaD",
              [
                745, 222, 741, 231, 735, 238, 716, 274, 708, 294, 699, 330, 695,
                356, 685, 405, 685, 415, 689, 470, 707, 600, 717, 740, 730, 850,
                730, 1e3, 990, 1e3, 990, 222,
              ],
            ],
            [
              "cintura",
              [
                290, 830, 302, 828, 318, 831, 338, 832, 424, 833, 431, 834, 608,
                833, 682, 830, 696, 827, 704, 830, 710, 830, 710, 925, 290, 925,
              ],
            ],
            [
              "punoI",
              [170, 884, 181, 885, 209, 883, 266, 884, 270, 1e3, 170, 1e3],
            ],
            [
              "punoD",
              [734, 884, 792, 883, 816, 885, 830, 884, 830, 1e3, 730, 1e3],
            ],
            [
              "capucha",
              [
                333, 184, 333, 187, 334, 190, 349, 204, 369, 221, 405, 246, 422,
                256, 451, 271, 477, 282, 499, 289, 514, 286, 536, 278, 558, 267,
                574, 258, 609, 235, 633, 216, 661, 192, 667, 184, 740, 120, 680,
                2, 320, 2, 260, 120,
              ],
            ],
          ],
          "cierre-derecha": [
            [
              "bolsillo",
              [
                316, 546, 321, 544, 334, 550, 355, 553, 355, 553, 357, 558, 357,
                576, 360, 594, 369, 632, 382, 666, 393, 687, 402, 698, 403, 712,
                430, 760, 430, 820, 402, 814, 374, 813, 356, 815, 352, 813, 350,
                807, 338, 801, 320, 800, 312, 802, 280, 802, 280, 546,
              ],
            ],
            [
              "cintura",
              [
                312, 802, 320, 800, 338, 801, 350, 807, 352, 813, 357, 815, 375,
                813, 402, 814, 480, 820, 556, 808, 569, 811, 580, 811, 590, 806,
                609, 806, 616, 801, 625, 800, 633, 795, 652, 796, 690, 796, 690,
                892, 280, 892, 280, 802,
              ],
            ],
            [
              "mangaD",
              [
                412, 312, 417, 310, 426, 301, 434, 296, 477, 275, 488, 271, 511,
                272, 522, 278, 555, 289, 562, 295, 581, 306, 590, 305, 590, 305,
                588, 326, 592, 356, 595, 420, 597, 436, 597, 484, 594, 525, 593,
                577, 590, 609, 586, 638, 578, 673, 578, 680, 576, 687, 569, 722,
                564, 742, 564, 758, 560, 767, 559, 794, 556, 810, 556, 820, 551,
                838, 553, 876, 551, 880, 545, 882, 545, 890, 560, 995, 400, 995,
                415, 890, 416, 882, 408, 864, 402, 846, 401, 832, 403, 818, 399,
                810, 401, 797, 401, 751, 402, 736, 416, 704, 416, 697, 410, 688,
                409, 667, 410, 644, 416, 610, 409, 598, 410, 577, 407, 561, 405,
                536, 405, 503, 407, 475, 408, 339, 410, 316, 412, 312,
              ],
            ],
            [
              "punoD",
              [
                428, 896, 431, 900, 441, 901, 451, 907, 469, 905, 487, 906, 512,
                904, 527, 902, 538, 894, 545, 894, 545, 995, 428, 995,
              ],
            ],
            [
              "capucha",
              [
                376, 210, 374, 206, 374, 203, 378, 195, 381, 193, 396, 187, 403,
                176, 418, 162, 451, 146, 461, 145, 492, 135, 496, 135, 514, 140,
                531, 147, 551, 159, 565, 172, 579, 188, 592, 209, 602, 217, 605,
                222, 617, 248, 618, 253, 616, 260, 617, 264, 622, 272, 700, 290,
                700, 2, 376, 2, 340, 210,
              ],
            ],
          ],
          "cierre-regular-derecha": [
            [
              "cintura",
              [330, 791, 440, 793, 540, 796, 640, 793, 640, 870, 330, 870],
            ],
            [
              "bolsillo",
              [
                330, 552, 374, 554, 377, 570, 378, 578, 380, 589, 383, 603, 386,
                617, 390, 630, 395, 644, 402, 660, 409, 675, 416, 688, 420, 697,
                411, 740, 405, 790, 330, 790,
              ],
            ],
            [
              "mangaD",
              [
                451, 882, 449, 879, 447, 875, 444, 869, 442, 861, 440, 850, 439,
                835, 438, 816, 438, 795, 437, 773, 437, 750, 436, 726, 436, 700,
                435, 673, 435, 646, 434, 620, 433, 595, 433, 571, 432, 548, 431,
                524, 430, 500, 429, 475, 428, 449, 427, 423, 425, 400, 424, 380,
                423, 365, 421, 354, 419, 346, 418, 338, 417, 330, 416, 321, 416,
                314, 416, 306, 416, 298, 418, 290, 421, 281, 424, 271, 428, 262,
                433, 253, 440, 245, 449, 238, 460, 231, 471, 226, 483, 222, 495,
                221, 507, 223, 519, 227, 532, 233, 543, 240, 552, 247, 559, 254,
                565, 263, 569, 271, 572, 281, 575, 290, 577, 300, 578, 309, 578,
                320, 578, 330, 577, 340, 576, 349, 574, 357, 571, 366, 569, 376,
                567, 390, 565, 408, 564, 429, 563, 452, 561, 476, 560, 500, 558,
                523, 557, 547, 555, 571, 554, 595, 552, 620, 550, 646, 548, 673,
                546, 700, 545, 726, 543, 750, 542, 773, 541, 795, 540, 816, 538,
                835, 537, 850, 535, 861, 532, 869, 530, 875, 528, 879, 526, 882,
                540, 1e3, 440, 1e3,
              ],
            ],
            [
              "punoD",
              [445, 884, 480, 886, 515, 886, 530, 884, 530, 1e3, 445, 1e3],
            ],
            [
              "capucha",
              [
                396, 222, 397, 220, 397, 217, 398, 213, 401, 209, 405, 205, 412,
                201, 420, 196, 430, 191, 440, 187, 450, 183, 459, 180, 468, 177,
                477, 175, 486, 173, 495, 173, 504, 174, 514, 176, 523, 178, 532,
                181, 540, 185, 547, 189, 554, 194, 559, 199, 565, 204, 570, 210,
                575, 216, 579, 222, 583, 228, 587, 234, 590, 240, 592, 246, 594,
                253, 596, 259, 597, 264, 598, 268, 700, 290, 700, 2, 330, 2,
                330, 222,
              ],
            ],
          ],
          "cierre-izquierda": [
            [
              "bolsillo",
              [
                684, 546, 678, 544, 665, 551, 645, 553, 645, 553, 642, 561, 642,
                576, 639, 593, 630, 633, 619, 662, 605, 689, 605, 699, 598, 707,
                597, 712, 570, 760, 570, 820, 598, 814, 625, 813, 643, 815, 647,
                814, 650, 807, 659, 801, 665, 800, 679, 800, 688, 802, 720, 802,
                720, 546,
              ],
            ],
            [
              "cintura",
              [
                688, 802, 679, 800, 664, 800, 659, 801, 651, 806, 648, 813, 643,
                815, 625, 813, 598, 814, 520, 820, 444, 808, 431, 811, 419, 811,
                409, 806, 389, 806, 381, 801, 372, 799, 364, 795, 348, 796, 310,
                796, 310, 892, 720, 892, 720, 802,
              ],
            ],
            [
              "mangaI",
              [
                588, 312, 583, 311, 573, 300, 563, 294, 540, 284, 520, 274, 511,
                271, 488, 272, 479, 277, 444, 289, 436, 295, 418, 306, 410, 305,
                410, 305, 411, 325, 406, 365, 404, 419, 402, 436, 402, 483, 406,
                548, 406, 578, 409, 609, 414, 638, 427, 708, 435, 740, 435, 758,
                439, 767, 440, 794, 444, 810, 444, 824, 448, 837, 447, 875, 449,
                879, 455, 882, 455, 890, 440, 995, 600, 995, 585, 890, 584, 882,
                596, 848, 598, 832, 596, 818, 600, 810, 598, 797, 598, 751, 597,
                737, 583, 704, 583, 697, 588, 689, 588, 678, 590, 667, 589, 644,
                583, 610, 590, 598, 589, 577, 592, 562, 594, 536, 594, 503, 592,
                475, 591, 340, 588, 312,
              ],
            ],
            [
              "punoI",
              [
                572, 896, 569, 899, 559, 901, 548, 907, 541, 905, 498, 905, 488,
                904, 471, 900, 461, 894, 455, 894, 455, 995, 572, 995,
              ],
            ],
            [
              "capucha",
              [
                624, 210, 625, 203, 621, 195, 611, 190, 580, 162, 556, 149, 545,
                146, 538, 145, 507, 135, 503, 135, 476, 143, 465, 148, 448, 160,
                435, 171, 420, 189, 402, 215, 389, 241, 382, 249, 381, 253, 383,
                260, 382, 265, 378, 272, 300, 290, 300, 2, 624, 2, 660, 210,
              ],
            ],
          ],
          "cierre-regular-izquierda": [
            [
              "cintura",
              [670, 791, 560, 793, 460, 796, 360, 793, 360, 870, 670, 870],
            ],
            [
              "bolsillo",
              [
                670, 552, 626, 554, 623, 570, 622, 578, 620, 589, 617, 603, 614,
                617, 610, 630, 605, 644, 598, 660, 591, 675, 584, 688, 580, 697,
                589, 740, 595, 790, 670, 790,
              ],
            ],
            [
              "mangaI",
              [
                549, 882, 551, 879, 553, 875, 556, 869, 558, 861, 560, 850, 561,
                835, 562, 816, 562, 795, 563, 773, 563, 750, 564, 726, 564, 700,
                565, 673, 565, 646, 566, 620, 567, 595, 567, 571, 568, 548, 569,
                524, 570, 500, 571, 475, 572, 449, 573, 423, 575, 400, 576, 380,
                577, 365, 579, 354, 581, 346, 582, 338, 583, 330, 584, 321, 584,
                314, 584, 306, 584, 298, 582, 290, 579, 281, 576, 271, 572, 262,
                567, 253, 560, 245, 551, 238, 540, 231, 529, 226, 517, 222, 505,
                221, 493, 223, 481, 227, 468, 233, 457, 240, 448, 247, 441, 254,
                435, 263, 431, 271, 428, 281, 425, 290, 423, 300, 422, 309, 422,
                320, 422, 330, 423, 340, 424, 349, 426, 357, 429, 366, 431, 376,
                433, 390, 435, 408, 436, 429, 437, 452, 439, 476, 440, 500, 442,
                523, 443, 547, 445, 571, 446, 595, 448, 620, 450, 646, 452, 673,
                454, 700, 455, 726, 457, 750, 458, 773, 459, 795, 460, 816, 462,
                835, 463, 850, 465, 861, 468, 869, 470, 875, 472, 879, 474, 882,
                460, 1e3, 560, 1e3,
              ],
            ],
            [
              "punoI",
              [555, 884, 517, 886, 484, 886, 470, 884, 470, 1e3, 555, 1e3],
            ],
            [
              "capucha",
              [
                604, 222, 603, 220, 603, 217, 602, 213, 599, 209, 595, 205, 588,
                201, 580, 196, 570, 191, 560, 187, 550, 183, 541, 180, 532, 177,
                523, 175, 514, 173, 505, 173, 496, 174, 486, 176, 477, 178, 468,
                181, 460, 185, 453, 189, 446, 194, 441, 199, 435, 204, 430, 210,
                425, 216, 421, 222, 417, 228, 413, 234, 410, 240, 408, 246, 406,
                253, 404, 259, 403, 264, 402, 268, 300, 290, 300, 2, 670, 2,
                670, 222,
              ],
            ],
          ],
        },
        ideas: "img/ind-ideas-v5.webp",
      },
      b = document.getElementById("est-cfg-base");
    f.base = b ? JSON.parse(b.textContent) : { variants: [] };
    var s = document.createElement("script");
    ((s.type = "application/json"),
      (s.id = "est-cfg"),
      (s.textContent = JSON.stringify(f)),
      document.body.appendChild(s));
  }
})(),
  (function () {
    "use strict";
    var CFG = JSON.parse(document.getElementById("est-cfg").textContent),
      ORDER = ["frente", "derecha", "espalda", "izquierda"];
    function esJog() {
      return P().tipo === "jogger";
    }
    var NOMBRE = {
        frente: "Frente",
        get espalda() {
          return esJog() ? "Atr\xE1s" : "Espalda";
        },
        get izquierda() {
          return esJog() ? "Pierna izquierda" : "Manga izquierda";
        },
        get derecha() {
          return esJog() ? "Pierna derecha" : "Manga derecha";
        },
      },
      FRENTE_MAX = 22,
      EST = [
        [10, 2, "est10", "Estampado hasta 10 cm"],
        [20, 3, "est20", "Estampado hasta 20 cm"],
        [29, 4, "est29", "Estampado hasta 29 cm"],
        [42, 6, "est42", "Estampado hasta 42 cm"],
        [50, 8, "est50", "Estampado hasta 50 cm"],
        [60, 10, "est60", "Estampado hasta 60 cm"],
      ],
      BOR = [
        [8, 6, "b8", "Bordado hasta 8 cm"],
        [15, 10, "b15", "Bordado hasta 15 cm"],
        [25, 18, "b25", "Bordado hasta 25 cm"],
        [30, 28, "b30", "Bordado hasta 30 cm"],
      ],
      FONTS = [
        "Anton",
        "Archivo Black",
        "Caveat",
        "Special Elite",
        "Bebas Neue",
        "Pacifico",
      ],
      BOR_MAX_COLORES = 12,
      BOR_LETRA_MIN = 0.8,
      BOR_LETRA_MIN_SCRIPT = 1.4,
      $ = function (s, r) {
        return (r || document).querySelector(s);
      },
      $$ = function (s, r) {
        return [].slice.call((r || document).querySelectorAll(s));
      },
      money = function () {
        return "";
      },
      esc = function (s) {
        return String(s).replace(/[&<>"]/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
      },
      S = {
        view: "frente",
        prenda: "hoodie-regular",
        color:
          CFG.colors.find(function (c) {
            return c.name === "Gris jaspeado";
          }) || CFG.colors[0],
        talla: null,
        states: {},
        files: [],
        partes: {},
        outfit: [],
      },
      PRENDAS = CFG.prendas || {};
    (function () {
      var m = /[?&]para=([a-z-]+)/.exec(location.search),
        k =
          m &&
          ({ joggers: "jogger-elastico", ninos: "nino-hoodie" }[m[1]] || m[1]);
      k && PRENDAS[k] && (S.prenda = k);
    })();
    function maxV(v) {
      var p = P();
      return v === "frente"
        ? p.frenteMax
        : v === "espalda"
          ? p.espaldaMax || 60
          : p.mangaMax || 42;
    }
    function defCm() {
      var p = P();
      return p.tipo === "jogger"
        ? Math.min(10, p.anchoMax)
        : p.cierre && S.view === "frente"
          ? 9
          : S.view === "espalda"
            ? Math.min(28, grandeCm())
            : Math.min(18, maxV(S.view));
    }
    function grandeCm() {
      return P().fam === "ninos" ? 28 : 42;
    }
    function grandeOk(o) {
      return !esJog() && /^D(EPI|TIN)/.test(o.lib || o.id || "");
    }
    function caja2(o) {
      return o.getBoundingRect(!0, !0);
    }
    function cruza(o, v) {
      if (!P().cierre || v !== "frente") return !1;
      var r = caja2(o),
        g = 0.014 * SIZE;
      return r.left < SIZE / 2 + g && r.left + r.width > SIZE / 2 - g;
    }
    function tope(o, v) {
      var m = Math.min(maxV(v), o.tecnica === "bordado" ? 30 : 60);
      if (v === "espalda" && !esJog()) {
        var A = vistasP().espalda.area,
          w = caja2(o).width / pxPorCm(v),
          wm = ((A[2] - A[0]) * 1.13 * SIZE) / pxPorCm(v);
        w > 0 &&
          (m = Math.min(
            m,
            Math.floor((cmOf(o, v) * Math.max(wm, grandeCm())) / w + 0.01),
          ));
      }
      return m;
    }
    function limite(o, v, cm) {
      var p = P(),
        bor = o.tecnica === "bordado",
        m = tope(o, v),
        don =
          v === "frente"
            ? "Al frente"
            : v === "espalda"
              ? esJog()
                ? "Atr\xE1s"
                : "En la espalda"
              : esJog()
                ? "En la pierna"
                : "En la manga";
      if (cm > m + 0.4)
        return [
          " \xB7 se ajusta al m\xE1ximo",
          don +
            (bor && m === 30 ? " el bordado llega" : " caben") +
            " hasta " +
            m +
            " cm" +
            (v === "frente" && p.bolsillo && !p.cierre
              ? " por el bolsillo"
              : "") +
            ". Puedes dejarlo as\xED como referencia: nuestro dise\xF1ador lo ajusta y solo pagas " +
            m +
            " cm.",
        ];
      if (cruza(o, v))
        return [
          " \xB7 junto al cierre",
          "Ese dise\xF1o queda encima del cierre y ah\xED no se estampa. Mu\xE9velo a un lado, o d\xE9jalo as\xED de referencia y nuestro dise\xF1ador lo acomoda contigo.",
        ];
      if (p.anchoMax) {
        var w = caja2(o).width / pxPorCm(v);
        if (w > p.anchoMax + 0.4)
          return [
            " \xB7 se ajusta al ancho de la pierna",
            "A lo ancho de la pierna caben " +
              p.anchoMax +
              " cm. Puedes dejarlo as\xED como referencia: nuestro dise\xF1ador lo ajusta contigo.",
          ];
      }
      return null;
    }
    function escala(o, cm, v) {
      var s = (cm * pxPorCm(v || vistaDe(o))) / Math.max(o.width, o.height);
      o.set({ scaleX: s, scaleY: s });
    }
    function posV(v) {
      var p = P(),
        q = p.px || 0.11;
      return esJog()
        ? v === "frente"
          ? [
              ["Muslo izquierdo", 0.5 + q, 0.34, 10],
              ["Muslo derecho", 0.5 - q, 0.34, 10],
              ["A lo largo, izquierda", 0.5 + q, 0.58, 0, -90],
              ["A lo largo, derecha", 0.5 - q, 0.58, 0, -90],
              ["Tobillo izquierdo", 0.5 + q, 0.83, 8],
              ["Tobillo derecho", 0.5 - q, 0.83, 8],
            ]
          : v === "espalda"
            ? [
                ["Bolsillo de atr\xE1s", 0.607, 0.19, 8],
                ["Muslo izquierdo", 0.5 - q, 0.42, 10],
                ["Muslo derecho", 0.5 + q, 0.42, 10],
                ["A lo largo, izquierda", 0.5 - q, 0.6, 0, -90],
                ["A lo largo, derecha", 0.5 + q, 0.6, 0, -90],
              ]
            : [
                ["Arriba", 0.5, 0.34, 10],
                ["Medio", 0.5, 0.52, 10],
                ["A lo largo", 0.5, 0.56, 0, -90],
                ["Tobillo", 0.5, 0.83, 8],
              ]
        : p.cierre && v === "frente"
          ? [
              ["Pecho izquierdo", 0.605, 0.36, 9],
              ["Pecho derecho", 0.395, 0.36, 9],
              ["Vertical izquierda", 0.605, 0.4, 0, -90],
              ["Vertical derecha", 0.395, 0.4, 0, -90],
            ]
          : {
              frente: [
                ["Pecho izquierdo", 0.6, 0.36, 9],
                ["Centro", 0.5, 0.43, 0],
                ["Pecho derecho", 0.4, 0.36, 9],
                ["Vertical al centro", 0.5, 0.42, 0, -90],
                ["Vertical a un lado", 0.385, 0.42, 0, -90],
              ],
              espalda: [
                ["Arriba", 0.5, 0.34, 0],
                ["Centro", 0.5, 0.5, 0],
                ["Abajo", 0.5, 0.66, 0],
                ["Vertical por la espalda", 0.5, 0.52, 0, -90],
                ["Toda la espalda", 0.5, 0.5, "todo"],
              ],
              derecha: [
                ["Arriba", 0.5, 0.4, 0],
                ["Medio", 0.5, 0.56, 0],
              ],
              izquierda: [
                ["Arriba", 0.5, 0.4, 0],
                ["Medio", 0.5, 0.56, 0],
              ],
            }[v];
    }
    function acomodar(de) {
      var p = P(),
        otra = (de.tipo === "jogger") !== esJog();
      ORDER.forEach(function (v) {
        (S.states[v] || []).forEach(function (o, i) {
          var mx = maxV(v);
          if (otra) {
            var l = posV(v),
              q = l[Math.min(i, l.length - 1)];
            (o.rotate(0),
              o.set({ left: q[1] * SIZE, top: q[2] * SIZE }),
              escala(o, Math.min(cmOf(o, v), mx, esJog() ? 10 : 18), v));
          } else cmOf(o, v) > mx && escala(o, mx, v);
          if (p.anchoMax) {
            var w = caja2(o).width / pxPorCm(v);
            w > p.anchoMax && escala(o, (cmOf(o, v) * p.anchoMax) / w, v);
          }
          (cruza(o, v) &&
            (escala(o, Math.min(9, cmOf(o, v)), v),
            o.set({ left: 0.605 * SIZE, top: Math.min(o.top, 0.44 * SIZE) })),
            o.setCoords());
        });
      });
    }
    function P() {
      return PRENDAS[S.prenda] || PRENDAS["hoodie-regular"];
    }
    function NOM() {
      return P().n;
    }
    var LADOS = {
      capuchas: ["capucha", "forro"],
      mangas: ["mangaI", "mangaD"],
      punos: ["punoI", "punoD"],
    };
    function partesN(z) {
      var r = {};
      return (
        (z = z && typeof z == "object" ? z : {}),
        Object.keys(z).forEach(function (k) {
          k === "mangas"
            ? (r.mangaI = r.mangaD = z[k])
            : k === "punos"
              ? (r.punoI = r.punoD = r.cintura = z[k])
              : (r[k] = z[k]);
        }),
        r
      );
    }
    var ZN = {
      capucha: "Capucha por fuera",
      forro: "Forro de la capucha",
      capuchas: "Capucha por fuera y por dentro",
      cuello: "Cuello",
      pretina: "Pretina",
      cintura: "Cintura",
      mangas: "Las dos mangas",
      mangaI: "Manga izquierda",
      mangaD: "Manga derecha",
      punos: "Los dos pu\xF1os",
      punoI: "Pu\xF1o izquierdo",
      punoD: "Pu\xF1o derecho",
      get cuerpo() {
        return esJog() ? "Piernas" : "Cuerpo";
      },
      get bolsillo() {
        return esJog() ? "Bolsillos" : "Bolsillo";
      },
    };
    function zonasV(pr, v) {
      return (
        (CFG.zonas || {})[((PRENDAS[pr] || {}).zona || pr) + "-" + v] || []
      );
    }
    function zonasP() {
      var h = { cuerpo: 1 };
      return (
        ["frente", "espalda"].forEach(function (v) {
          zonasV(S.prenda, v).forEach(function (z) {
            h[z[0]] = 1;
          });
        }),
        [
          "capucha",
          "forro",
          "cuello",
          "pretina",
          "cuerpo",
          "bolsillo",
          "mangaI",
          "mangaD",
          "punoI",
          "punoD",
          "cintura",
        ].filter(function (k) {
          return h[k];
        })
      );
    }
    function colorDe(z) {
      var n = S.partes[z];
      return (
        (n &&
          coloresP().find(function (q) {
            return q.name === n;
          })) ||
        (z === "forro" && S.partes.capucha ? colorDe("capucha") : S.color)
      );
    }
    function partesR() {
      var r = {},
        hay = !1;
      return (
        zonasP().forEach(function (z) {
          var q = colorDe(z);
          z !== "cuerpo" &&
          (S.partes[z] || z === "forro") &&
          q.name !== S.color.name
            ? ((r[z] = q), (hay = !0))
            : z === "forro" && r.capucha && (r[z] = q);
        }),
        hay ? r : null
      );
    }
    function colorVista() {
      return S.view === "derecha" || S.view === "izquierda"
        ? colorDe(S.view === "derecha" ? "mangaD" : "mangaI")
        : S.color;
    }
    function colorTxt() {
      var r = partesR();
      return r
        ? ZN.cuerpo +
            " " +
            S.color.name +
            (function () {
              var ya = {},
                t = "";
              return (
                Object.keys(LADOS).forEach(function (g) {
                  var a = r[LADOS[g][0]],
                    b = r[LADOS[g][1]];
                  a &&
                    b &&
                    a.name === b.name &&
                    ((ya[LADOS[g][0]] = g), (ya[LADOS[g][1]] = 1));
                }),
                Object.keys(r).forEach(function (z) {
                  ya[z] !== 1 &&
                    (t += " \xB7 " + ZN[ya[z] || z] + " " + r[z].name);
                }),
                t
              );
            })()
        : S.color.name;
    }
    function apilar(t) {
      return String(t)
        .replace(/\n/g, " ")
        .split("")
        .map(function (x) {
          return x === " " ? "" : x;
        })
        .join("\n");
    }
    function desapilar(t) {
      return String(t)
        .split("\n")
        .map(function (x) {
          return x === "" ? " " : x;
        })
        .join("");
    }
    function txtDe(o) {
      return o.apil ? desapilar(o.text) : o.text;
    }
    function vistasP() {
      return P().views || CFG.views;
    }
    function coloresP() {
      return P().colors || CFG.colors;
    }
    var root = $("#est"),
      sum = $("#est-sum"),
      stage = $(".stage", root),
      base = $(".est-base", root),
      bctx = base.getContext("2d"),
      SIZE = 600,
      canvas = new fabric.Canvas("est-canvas", {
        width: SIZE,
        height: SIZE,
        preserveObjectStacking: !0,
        selection: !1,
      });
    fabric.Object.prototype.set({
      transparentCorners: !1,
      cornerColor: "#d7ff3a",
      cornerStrokeColor: "#0f2e33",
      borderColor: "#d7ff3a",
      cornerSize: 14,
      touchCornerSize: 30,
      cornerStyle: "circle",
      padding: 4,
    });
    function fit() {
      var w = stage.clientWidth;
      if (w) {
        var z = w / SIZE;
        (canvas.setZoom(z),
          canvas.setWidth(SIZE * z),
          canvas.setHeight(SIZE * z),
          canvas.calcOffset());
      }
    }
    window.addEventListener("resize", fit);
    function vistaDe(o) {
      return canvas.getObjects().indexOf(o) >= 0
        ? S.view
        : ORDER.filter(function (v) {
            return (S.states[v] || []).indexOf(o) >= 0;
          })[0] || S.view;
    }
    function pxPorCm(v) {
      var p = P();
      return SIZE / ((p.cmV && p.cmV[v || S.view]) || p.cm || CFG.cmPerWidth);
    }
    function cmOf(o, v) {
      return (
        Math.max(o.getScaledWidth(), o.getScaledHeight()) /
        pxPorCm(v || vistaDe(o))
      );
    }
    var BN = 1e3,
      VD = {},
      CACHE = {};
    function cargarVista(v) {
      var pr = S.prenda,
        kv = pr + "|" + v;
      if (VD[kv]) return VD[kv].p;
      var V = (VD[kv] = { z: zonasV(pr, v) });
      return (
        (V.p = new Promise(function (res) {
          var im = new Image();
          ((im.crossOrigin = "anonymous"),
            (im.onload = function () {
              var c = document.createElement("canvas");
              c.width = c.height = BN;
              var x = c.getContext("2d");
              x.drawImage(im, 0, 0, BN, BN);
              for (
                var d = x.getImageData(0, 0, BN, BN).data,
                  n = BN * BN,
                  L = new Float32Array(n),
                  A = new Uint8ClampedArray(n),
                  sm = 0,
                  ct = 0,
                  i = 0;
                i < n;
                i++
              ) {
                var a = d[i * 4 + 3];
                if (((A[i] = a), a)) {
                  var l =
                    (0.299 * d[i * 4] +
                      0.587 * d[i * 4 + 1] +
                      0.114 * d[i * 4 + 2]) /
                    255;
                  ((L[i] = l), a > 200 && ((sm += l), ct++));
                }
              }
              ((V.L = L),
                (V.A = A),
                (V.m = ct ? sm / ct : 0.9),
                (V.R = relieve(L, A, V.m, BN)),
                (V.id = kv),
                res(V));
            }),
            (im.onerror = function () {
              res(null);
            }),
            (im.src = (PRENDAS[pr].views || CFG.views)[v].img));
        })),
        V.p
      );
    }
    function rgb(h) {
      return (
        (h = h.replace("#", "")),
        [0, 2, 4].map(function (i) {
          return parseInt(h.substr(i, 2), 16) / 255;
        })
      );
    }
    function soft(c, s) {
      return s <= 0.5
        ? c - (1 - 2 * s) * c * (1 - c)
        : c +
            (2 * s - 1) *
              ((c <= 0.25 ? ((16 * c - 12) * c + 4) * c : Math.sqrt(c)) - c);
    }
    function tinta(h) {
      var q = rgb(h),
        l = 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2],
        s = 0.075 * Math.max(0, 1 - l / 0.12);
      return q.map(function (c) {
        return Math.min(0.93, Math.max(0.05, c + s));
      });
    }
    function relieve(L, A, m, N) {
      var n = N * N,
        r = Math.max(1, Math.round((24 * N) / 1e3)),
        a = new Float32Array(n),
        b = new Float32Array(n),
        o = new Int8Array(n),
        i,
        x,
        y,
        t,
        ac,
        d = 2 * r + 1;
      for (i = 0; i < n; i++) a[i] = A[i] > 100 ? L[i] : m;
      function pasa() {
        for (y = 0; y < N; y++) {
          var f = y * N;
          for (ac = 0, t = -r; t <= r; t++)
            ac += a[f + Math.max(0, Math.min(N - 1, t))];
          for (x = 0; x < N; x++)
            ((b[f + x] = ac / d),
              (ac +=
                a[f + Math.min(N - 1, x + r + 1)] - a[f + Math.max(0, x - r)]));
        }
        for (x = 0; x < N; x++) {
          for (ac = 0, t = -r; t <= r; t++)
            ac += b[Math.max(0, Math.min(N - 1, t)) * N + x];
          for (y = 0; y < N; y++)
            ((a[y * N + x] = ac / d),
              (ac +=
                b[Math.min(N - 1, y + r + 1) * N + x] -
                b[Math.max(0, y - r) * N + x]));
        }
      }
      for (pasa(), pasa(), i = 0; i < n; i++) {
        var v = ((A[i] > 100 ? L[i] : m) - a[i]) * 500;
        o[i] = v > 127 ? 127 : v < -127 ? -127 : v;
      }
      return o;
    }
    function trazoZona(x, p, k) {
      x.beginPath();
      for (var i = 0; i < p.length; i += 2)
        x[i ? "lineTo" : "moveTo"](p[i] * k, p[i + 1] * k);
      x.closePath();
    }
    function mapaColor(V, color, partes, N, f) {
      var m = document.createElement("canvas");
      m.width = m.height = N;
      var x = m.getContext("2d", { willReadFrequently: !0 });
      return (
        (x.fillStyle = f(color)),
        x.fillRect(0, 0, N, N),
        V.z.forEach(function (z) {
          ((x.fillStyle = f(
            partes[z[0]] || (z[0] === "forro" && partes.capucha) || color,
          )),
            trazoZona(x, z[1], N / 1e3),
            x.fill());
        }),
        x.getImageData(0, 0, N, N).data
      );
    }
    function pintado(V, color, partes) {
      var N = V.N || BN,
        ps = partes ? Object.keys(partes) : [],
        k =
          V.id +
          "|" +
          N +
          "|" +
          color.hex +
          "|" +
          (color.jasp ? 1 : 0) +
          ps
            .map(function (z) {
              return z + partes[z].hex + (partes[z].jasp ? 1 : 0);
            })
            .join();
      if (CACHE[k]) return CACHE[k];
      var col = tinta(color.hex),
        mapa = null,
        mj = null;
      ps.length &&
        ((mapa = mapaColor(V, color, partes, N, function (q) {
          return (
            "rgb(" +
            tinta(q.hex)
              .map(function (v) {
                return Math.round(v * 255);
              })
              .join() +
            ")"
          );
        })),
        (color.jasp ||
          ps.some(function (z) {
            return partes[z].jasp;
          })) &&
          (mj = mapaColor(V, color, partes, N, function (q) {
            return q.jasp ? "#fff" : "#000";
          })));
      var t = document.createElement("canvas");
      t.width = t.height = N;
      for (
        var tx = t.getContext("2d"),
          img = tx.createImageData(N, N),
          o = img.data,
          L = V.L,
          A = V.A,
          m = V.m,
          n = N * N,
          seed = 7,
          i = 0;
        i < n;
        i++
      ) {
        var a = A[i];
        if (a) {
          var s = 0.5 + (L[i] - m) * 2.6;
          s = s < 0 ? 0 : s > 1 ? 1 : s;
          var ao = 0.8 + 0.2 * Math.min(1, L[i] / m),
            nz = 0,
            j = mj ? mj[i * 4] / 255 : color.jasp && !mapa ? 1 : 0;
          j &&
            ((seed = (seed * 16807) % 2147483647),
            (nz = (seed / 2147483647 - 0.5) * 0.12 * j));
          var q0 = mapa ? mapa[i * 4] / 255 : col[0],
            q1 = mapa ? mapa[i * 4 + 1] / 255 : col[1],
            q2 = mapa ? mapa[i * 4 + 2] / 255 : col[2],
            lu = 0.299 * q0 + 0.587 * q1 + 0.114 * q2,
            rv = V.R[i] / 500,
            pl = 0,
            su = 0,
            mu = 1,
            h0;
          lu < 0.42
            ? ((h0 = (L[i] - m) / m + 0.12),
              (h0 = h0 < -0.1 ? -0.1 : h0 > 0.3 ? 0.3 : h0),
              (pl = (1 - lu / 0.42) * (rv * (rv > 0 ? 0.79 : 0.58) + 0.1 * h0)),
              (su = (pl * 0.4) / Math.max(q0, q1, q2, 0.05)),
              (pl *= 0.6))
            : lu > 0.75 &&
              ((h0 = rv * 1.6),
              (mu =
                1 +
                ((lu - 0.75) / 0.25) *
                  (h0 < -0.25 ? -0.25 : h0 > 0.02 ? 0.02 : h0)));
          for (var c2 = 0; c2 < 3; c2++) {
            var qc = c2 === 0 ? q0 : c2 === 1 ? q1 : q2,
              r = (soft(qc, s) * ao + pl + su * qc) * mu + nz;
            o[i * 4 + c2] = r <= 0 ? 0 : r >= 1 ? 255 : r * 255;
          }
          o[i * 4 + 3] = a;
        }
      }
      tx.putImageData(img, 0, 0);
      var ks = Object.keys(CACHE);
      return (ks.length > 40 && delete CACHE[ks[0]], (CACHE[k] = t), t);
    }
    var MINI = {};
    function miniVista(pr, v) {
      var k = pr + "|" + v;
      return MINI[k]
        ? MINI[k]
        : (MINI[k] = new Promise(function (res) {
            var N = 200,
              im = new Image();
            ((im.crossOrigin = "anonymous"),
              (im.onload = function () {
                var c = document.createElement("canvas");
                c.width = c.height = N;
                var x = c.getContext("2d");
                ((x.imageSmoothingQuality = "high"),
                  x.drawImage(im, 0, 0, N, N));
                for (
                  var d = x.getImageData(0, 0, N, N).data,
                    n = N * N,
                    L = new Float32Array(n),
                    A = new Uint8ClampedArray(n),
                    sm = 0,
                    ct = 0,
                    i = 0;
                  i < n;
                  i++
                ) {
                  var a = (A[i] = d[i * 4 + 3]);
                  a &&
                    ((L[i] =
                      (0.299 * d[i * 4] +
                        0.587 * d[i * 4 + 1] +
                        0.114 * d[i * 4 + 2]) /
                      255),
                    a > 200 && ((sm += L[i]), ct++));
                }
                var me = ct ? sm / ct : 0.9;
                res({
                  L: L,
                  A: A,
                  m: me,
                  R: relieve(L, A, me, N),
                  id: k,
                  N: N,
                  z: zonasV(pr, v),
                });
              }),
              (im.onerror = function () {
                ((MINI[k] = null), res(null));
              }),
              (im.src =
                (PRENDAS[pr].views || CFG.views)[v].img));
          }));
    }
    function pintarBase(v) {
      return cargarVista(v).then(function (V) {
        if (!(!V || v !== S.view)) {
          var nuevo = pintado(V, S.color, partesR());
          if (S.anim) {
            var f = S.anim;
            ((S.anim = null), f(nuevo));
            return;
          }
          ((S.dib = (S.dib || 0) + 1),
            bctx.clearRect(0, 0, BN, BN),
            bctx.drawImage(nuevo, 0, 0));
        }
      });
    }
    function procesar(url, tol, huecos) {
      return new Promise(function (res) {
        var im = new Image();
        ((im.onload = function () {
          var W = im.width,
            H = im.height,
            sc = Math.min(1, 1600 / Math.max(W, H));
          ((W = Math.max(1, Math.round(W * sc))),
            (H = Math.max(1, Math.round(H * sc))));
          var c = document.createElement("canvas");
          ((c.width = W), (c.height = H));
          var x = c.getContext("2d");
          ((x.imageSmoothingQuality = "high"), x.drawImage(im, 0, 0, W, H));
          var orig = c.toDataURL("image/png"),
            id = x.getImageData(0, 0, W, H),
            d = id.data,
            n = W * H,
            i,
            k,
            borde = [],
            orilla = Math.max(1, Math.min(3, Math.floor(Math.min(W, H) / 40)));
          for (k = 0; k < orilla; k++) {
            for (i = 0; i < W; i++) borde.push(k * W + i, (H - 1 - k) * W + i);
            for (i = orilla; i < H - orilla; i++)
              borde.push(i * W + k, i * W + W - 1 - k);
          }
          var trans = 0;
          if (
            (borde.forEach(function (p2) {
              d[p2 * 4 + 3] < 30 && trans++;
            }),
            trans > borde.length * 0.6)
          )
            return res({ orig: orig, cut: orig, liso: !1, ya: !0 });
          borde = borde.filter(function (p2) {
            return d[p2 * 4 + 3] >= 30;
          });
          function dc(r1, g1, b1, r22, g2, b2) {
            var a = r1 - r22,
              b = g1 - g2,
              e4 = b1 - b2;
            return Math.sqrt(a * a * 0.3 + b * b * 0.59 + e4 * e4 * 0.11) * 1.9;
          }
          var bins = {},
            falso = null;
          (borde.forEach(function (p2) {
            var r = d[p2 * 4],
              g = d[p2 * 4 + 1],
              b = d[p2 * 4 + 2];
            if (!(Math.max(r, g, b) - Math.min(r, g, b) > 14)) {
              var q2 = Math.round((r + g + b) / 3 / 6);
              bins[q2] = (bins[q2] || 0) + 1;
            }
          }),
            (function () {
              var ks = Object.keys(bins).map(Number),
                suma = function (q3) {
                  return (
                    (bins[q3 - 1] || 0) + (bins[q3] || 0) + (bins[q3 + 1] || 0)
                  );
                };
              if (ks.length) {
                ks.sort(function (a2, b2) {
                  return suma(b2) - suma(a2);
                });
                var a = ks[0],
                  b = ks.find(function (q3) {
                    return Math.abs(q3 - a) >= 3;
                  });
                if (b != null) {
                  var pa = suma(a) / borde.length,
                    pb = suma(b) / borde.length;
                  if (!(pa + pb < 0.7 || pb < 0.2)) {
                    var v12 = a * 6,
                      v22 = b * 6,
                      m = (v12 + v22) / 2,
                      dif = Math.abs(v12 - v22);
                    if (!(dif > 130)) {
                      for (
                        var tramos = [], prev = null, len = 0, q2 = 0;
                        q2 < W;
                        q2++
                      ) {
                        var g =
                            (d[(W * Math.min(2, H - 1) + q2) * 4] +
                              d[(W * Math.min(2, H - 1) + q2) * 4 + 1] +
                              d[(W * Math.min(2, H - 1) + q2) * 4 + 2]) /
                            3,
                          s = g > m;
                        s === prev
                          ? len++
                          : (prev !== null && tramos.push(len),
                            (prev = s),
                            (len = 1));
                      }
                      if (!(tramos.length < 5)) {
                        var o = tramos.slice(1).sort(function (p2, q3) {
                            return p2 - q3;
                          }),
                          md3 = o[o.length >> 1];
                        if (!(md3 < 3)) {
                          var ok =
                            o.filter(function (t) {
                              return (
                                Math.abs(t - md3) <= Math.max(2, md3 * 0.25)
                              );
                            }).length / o.length;
                          ok > 0.6 &&
                            (falso = {
                              a: Math.min(v12, v22),
                              b: Math.max(v12, v22),
                              t: md3,
                            });
                        }
                      }
                    }
                  }
                }
              }
            })());
          var fondo = null,
            share = 0;
          function base2(p2, g) {
            var u = (p2 % W) / W - 0.5,
              v = ((p2 / W) | 0) / H - 0.5;
            return g === 0
              ? [1]
              : g === 1
                ? [1, u, v]
                : [1, u, v, u * u, v * v, u * v];
          }
          function resolver(A, B3) {
            var m = A.length,
              i2,
              j,
              k2;
            for (i2 = 0; i2 < m; i2++) {
              var mx = i2;
              for (j = i2 + 1; j < m; j++)
                Math.abs(A[j][i2]) > Math.abs(A[mx][i2]) && (mx = j);
              var t = A[i2];
              if (
                ((A[i2] = A[mx]),
                (A[mx] = t),
                (t = B3[i2]),
                (B3[i2] = B3[mx]),
                (B3[mx] = t),
                Math.abs(A[i2][i2]) < 1e-9)
              )
                return null;
              for (j = i2 + 1; j < m; j++) {
                var f = A[j][i2] / A[i2][i2];
                for (k2 = i2; k2 < m; k2++) A[j][k2] -= f * A[i2][k2];
                for (k2 = 0; k2 < 3; k2++) B3[j][k2] -= f * B3[i2][k2];
              }
            }
            var X = [];
            for (i2 = m - 1; i2 >= 0; i2--)
              for (X[i2] = [0, 0, 0], k2 = 0; k2 < 3; k2++) {
                var s = B3[i2][k2];
                for (j = i2 + 1; j < m; j++) s -= A[i2][j] * X[j][k2];
                X[i2][k2] = s / A[i2][i2];
              }
            return X;
          }
          function ajustar(g, ini2) {
            for (
              var pts =
                  borde.length > 4e3
                    ? borde.filter(function (_, q2) {
                        return q2 % Math.ceil(borde.length / 4e3) === 0;
                      })
                    : borde,
                sel = ini2 ? pts.filter(ini2) : pts,
                X = null,
                sh = 0,
                it = 0;
              it < 7;
              it++
            ) {
              if (sel.length < 12) return null;
              var m = g === 0 ? 1 : g === 1 ? 3 : 6,
                A = [],
                B3 = [],
                i2,
                j;
              for (i2 = 0; i2 < m; i2++) {
                for (A[i2] = [], j = 0; j < m; j++) A[i2][j] = 0;
                B3[i2] = [0, 0, 0];
              }
              if (
                (sel.forEach(function (p2) {
                  var b = base2(p2, g);
                  for (i2 = 0; i2 < m; i2++) {
                    for (j = 0; j < m; j++) A[i2][j] += b[i2] * b[j];
                    for (j = 0; j < 3; j++) B3[i2][j] += b[i2] * d[p2 * 4 + j];
                  }
                }),
                (X = resolver(A, B3)),
                !X)
              )
                return null;
              var es = pts.map(function (p2) {
                  for (
                    var b = base2(p2, g), v = [0, 0, 0], i3 = 0;
                    i3 < b.length;
                    i3++
                  )
                    for (var j2 = 0; j2 < 3; j2++) v[j2] += b[i3] * X[i3][j2];
                  return dc(
                    d[p2 * 4],
                    d[p2 * 4 + 1],
                    d[p2 * 4 + 2],
                    v[0],
                    v[1],
                    v[2],
                  );
                }),
                ord = es.slice().sort(function (a, b) {
                  return a - b;
                }),
                lim = Math.max(
                  16,
                  Math.min(70, ord[Math.floor(ord.length * 0.5)] * 1.6),
                );
              ((sel = pts.filter(function (_, q2) {
                return es[q2] <= lim;
              })),
                (sh =
                  es.filter(function (e4) {
                    return e4 <= 18;
                  }).length / pts.length));
            }
            return { g: g, X: X, sh: sh };
          }
          if (falso) share = 1;
          else {
            var hist = {},
              top = null,
              tn = 0;
            borde.forEach(function (p2) {
              var q2 =
                (d[p2 * 4] >> 4) +
                "_" +
                (d[p2 * 4 + 1] >> 4) +
                "_" +
                (d[p2 * 4 + 2] >> 4);
              ((hist[q2] = (hist[q2] || 0) + 1),
                hist[q2] > tn && ((tn = hist[q2]), (top = q2)));
            });
            var tc = (top || "0_0_0").split("_").map(function (v) {
                return v * 16 + 8;
              }),
              cerca = function (p2) {
                return (
                  dc(
                    d[p2 * 4],
                    d[p2 * 4 + 1],
                    d[p2 * 4 + 2],
                    tc[0],
                    tc[1],
                    tc[2],
                  ) < 30
                );
              },
              op = [
                ajustar(0, cerca),
                ajustar(1, cerca),
                ajustar(1),
                ajustar(2),
              ].filter(Boolean);
            op.forEach(function (o) {
              (!fondo || o.sh > share + 0.07) && ((fondo = o), (share = o.sh));
            });
          }
          var bg = new Float32Array(n * 3),
            F1 = falso;
          if (!F1 && fondo)
            for (i = 0; i < n; i++) {
              var bb = base2(i, fondo.g),
                v0 = 0,
                v1 = 0,
                v2 = 0;
              for (k = 0; k < bb.length; k++)
                ((v0 += bb[k] * fondo.X[k][0]),
                  (v1 += bb[k] * fondo.X[k][1]),
                  (v2 += bb[k] * fondo.X[k][2]));
              ((bg[i * 3] = v0 < 0 ? 0 : v0 > 255 ? 255 : v0),
                (bg[i * 3 + 1] = v1 < 0 ? 0 : v1 > 255 ? 255 : v1),
                (bg[i * 3 + 2] = v2 < 0 ? 0 : v2 > 255 ? 255 : v2));
            }
          else if (F1)
            for (i = 0; i < n; i++) {
              var gm = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3,
                gv = gm < F1.a ? F1.a : gm > F1.b ? F1.b : gm;
              bg[i * 3] = bg[i * 3 + 1] = bg[i * 3 + 2] = gv;
            }
          var D = new Float32Array(n),
            L = new Float32Array(n);
          for (i = 0; i < n; i++)
            ((D[i] = dc(
              d[i * 4],
              d[i * 4 + 1],
              d[i * 4 + 2],
              bg[i * 3],
              bg[i * 3 + 1],
              bg[i * 3 + 2],
            )),
              (L[i] =
                0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]));
          var ruido = borde
            .map(function (p2) {
              return D[p2];
            })
            .sort(function (a, b) {
              return a - b;
            });
          ruido = ruido[Math.floor(ruido.length * share * 0.9)] || 0;
          var hard = F1
              ? Math.max(14, tol * 0.6)
              : tol === 34
                ? Math.max(18, Math.min(34, 15 + ruido * 2.4))
                : tol,
            soft2 = hard * 1.7,
            liso = !!F1 || share > 0.6,
            nSom = 0;
          function sombra(p2) {
            if (F1 || tol < 20) return !1;
            var lb =
              0.3 * bg[p2 * 3] + 0.59 * bg[p2 * 3 + 1] + 0.11 * bg[p2 * 3 + 2];
            if (lb < 150) return !1;
            var q2 = L[p2] / lb;
            if (
              q2 < 0.6 ||
              q2 > 1.02 ||
              Math.abs(d[p2 * 4] - bg[p2 * 3] * q2) > 7 ||
              Math.abs(d[p2 * 4 + 1] - bg[p2 * 3 + 1] * q2) > 7 ||
              Math.abs(d[p2 * 4 + 2] - bg[p2 * 3 + 2] * q2) > 7
            )
              return !1;
            var px2 = p2 % W,
              a = px2 > 1 ? L[p2 - 2] : L[p2],
              b = px2 < W - 2 ? L[p2 + 2] : L[p2],
              u = p2 >= 2 * W ? L[p2 - 2 * W] : L[p2],
              w = p2 < n - 2 * W ? L[p2 + 2 * W] : L[p2];
            return Math.abs(a - b) < 7 && Math.abs(u - w) < 7;
          }
          function dist(f) {
            var o = new Uint8Array(n),
              i2,
              x2,
              a;
            for (i2 = 0; i2 < n; i2++) o[i2] = f(i2) ? 0 : 250;
            for (i2 = 0; i2 < n; i2++)
              ((a = o[i2]),
                a &&
                  ((x2 = i2 % W),
                  x2 > 0 && o[i2 - 1] + 1 < a && (a = o[i2 - 1] + 1),
                  i2 >= W &&
                    (o[i2 - W] + 1 < a && (a = o[i2 - W] + 1),
                    x2 > 0 &&
                      o[i2 - W - 1] + 1.4 < a &&
                      (a = o[i2 - W - 1] + 1),
                    x2 < W - 1 &&
                      o[i2 - W + 1] + 1.4 < a &&
                      (a = o[i2 - W + 1] + 1)),
                  (o[i2] = a)));
            for (i2 = n - 1; i2 >= 0; i2--)
              ((a = o[i2]),
                a &&
                  ((x2 = i2 % W),
                  x2 < W - 1 && o[i2 + 1] + 1 < a && (a = o[i2 + 1] + 1),
                  i2 < n - W &&
                    (o[i2 + W] + 1 < a && (a = o[i2 + W] + 1),
                    x2 < W - 1 &&
                      o[i2 + W + 1] + 1.4 < a &&
                      (a = o[i2 + W + 1] + 1),
                    x2 > 0 &&
                      o[i2 + W - 1] + 1.4 < a &&
                      (a = o[i2 + W - 1] + 1)),
                  (o[i2] = a)));
            return o;
          }
          var vis = new Uint8Array(n),
            q = new Int32Array(n),
            qh = 0,
            qt = 0,
            can = new Uint8Array(n),
            gap = Math.max(1, Math.round(Math.max(W, H) / 420));
          if (liso) {
            for (i = 0; i < n; i++)
              d[i * 4 + 3] < 30 || D[i] <= hard
                ? (can[i] = 1)
                : sombra(i) && ((can[i] = 1), nSom++);
            var aT = dist(function (i2) {
                return !can[i2];
              }),
              meter = function (p2) {
                !vis[p2] &&
                  can[p2] &&
                  aT[p2] > gap &&
                  ((vis[p2] = 1), (q[qt++] = p2));
              };
            for (i = 0; i < W; i++) (meter(i), meter((H - 1) * W + i));
            for (i = 0; i < H; i++) (meter(i * W), meter(i * W + W - 1));
            for (; qh < qt;) {
              var p = q[qh++],
                px = p % W;
              (px > 0 && meter(p - 1),
                px < W - 1 && meter(p + 1),
                p >= W && meter(p - W),
                p < n - W && meter(p + W));
            }
            for (var ini = 0, st0 = 0; st0 <= gap + 1; st0++) {
              var fin0 = qt;
              for (qh = ini; qh < fin0; qh++)
                ((p = q[qh]),
                  (px = p % W),
                  [
                    px > 0 ? p - 1 : -1,
                    px < W - 1 ? p + 1 : -1,
                    p - W,
                    p < n - W ? p + W : -1,
                  ].forEach(function (z2) {
                    z2 >= 0 &&
                      !vis[z2] &&
                      can[z2] &&
                      ((vis[z2] = 1), (q[qt++] = z2));
                  }));
              if (((ini = fin0), qt === fin0)) break;
            }
          }
          if (liso && !F1 && tol >= 20 && nSom > n * 0.004)
            for (var vu = 0; vu < 5; vu++) {
              var nue = [];
              for (i = 0; i < n; i++)
                if (vis[i] !== 1) {
                  var sx3 = i % W,
                    ve =
                      sx3 > 0 && vis[i - 1] === 1
                        ? i - 1
                        : sx3 < W - 1 && vis[i + 1] === 1
                          ? i + 1
                          : i >= W && vis[i - W] === 1
                            ? i - W
                            : i < n - W && vis[i + W] === 1
                              ? i + W
                              : -1;
                  if (!(ve < 0)) {
                    var lb2 =
                      0.3 * bg[i * 3] +
                      0.59 * bg[i * 3 + 1] +
                      0.11 * bg[i * 3 + 2];
                    if (lb2 < 150) break;
                    var r2 = L[i] / lb2;
                    r2 < 0.55 ||
                      r2 > 1.03 ||
                      (Math.abs(d[i * 4] - bg[i * 3] * r2) < 13 &&
                        Math.abs(d[i * 4 + 1] - bg[i * 3 + 1] * r2) < 13 &&
                        Math.abs(d[i * 4 + 2] - bg[i * 3 + 2] * r2) < 13 &&
                        dc(
                          d[i * 4],
                          d[i * 4 + 1],
                          d[i * 4 + 2],
                          d[ve * 4],
                          d[ve * 4 + 1],
                          d[ve * 4 + 2],
                        ) < 26 &&
                        nue.push(i));
                  }
                }
              if (!nue.length) break;
              nue.forEach(function (p2) {
                vis[p2] = 1;
              });
            }
          var usados = huecos,
            cn = {},
            tot = 0,
            dbg = [];
          if (liso) {
            for (i = 0; i < n; i++)
              if (!vis[i] && D[i] > soft2) {
                var ck =
                  (d[i * 4] >> 6) +
                  "_" +
                  (d[i * 4 + 1] >> 6) +
                  "_" +
                  (d[i * 4 + 2] >> 6);
                ((cn[ck] = (cn[ck] || 0) + 1), tot++);
              }
            var ncol = 0;
            for (k in cn) cn[k] > tot * 0.05 && ncol++;
            var auto = usados === void 0,
              dE = dist(function (i2) {
                return vis[i2] === 1;
              }),
              et = new Int32Array(n),
              pz = [null],
              cola,
              cab,
              e,
              ex;
            for (i = 0; i < n; i++)
              if (!(vis[i] === 1 || et[i])) {
                var id2 = pz.length,
                  B = { x0: W, x1: 0, y0: H, y1: 0, n: 0 };
                for (cola = [i], cab = 0, et[i] = id2; cab < cola.length;) {
                  ((e = cola[cab++]), (ex = e % W));
                  var ey = (e / W) | 0;
                  (B.n++,
                    ex < B.x0 && (B.x0 = ex),
                    ex > B.x1 && (B.x1 = ex),
                    ey < B.y0 && (B.y0 = ey),
                    ey > B.y1 && (B.y1 = ey),
                    [
                      ex > 0 ? e - 1 : -1,
                      ex < W - 1 ? e + 1 : -1,
                      e - W,
                      e + W < n ? e + W : -1,
                    ].forEach(function (z2) {
                      z2 >= 0 &&
                        !et[z2] &&
                        vis[z2] !== 1 &&
                        ((et[z2] = id2), cola.push(z2));
                    }));
                }
                pz.push(B);
              }
            var gr = pz.filter(function (b) {
              return b && b.n >= 20 && b.y1 - b.y0 >= 6;
            });
            gr.forEach(function (b) {
              var h = b.y1 - b.y0 + 1,
                c0 = (b.y0 + b.y1) / 2,
                m = 0;
              h > H * 0.6 ||
                (gr.forEach(function (o) {
                  if (o !== b) {
                    var h2 = o.y1 - o.y0 + 1;
                    h2 > h * 0.62 &&
                      h2 < h * 1.6 &&
                      Math.abs((o.y0 + o.y1) / 2 - c0) < h * 0.4 &&
                      Math.max(o.x0 - b.x1, b.x0 - o.x1) < h * 4 &&
                      m++;
                  }
                }),
                (b.letra = m >= 2));
            });
            var sm = new Uint8Array(n);
            for (i = 0; i < n; i++)
              if (!(
                vis[i] === 1 ||
                sm[i] ||
                (D[i] > hard && d[i * 4 + 3] >= 30)
              )) {
                ((cola = [i]), (cab = 0));
                var mn = 999,
                  mxx = -1,
                  abre = 0,
                  ds = [];
                for (sm[i] = 1; cab < cola.length;) {
                  ((e = cola[cab++]),
                    (ex = e % W),
                    L[e] < mn && (mn = L[e]),
                    L[e] > mxx && (mxx = L[e]));
                  var orl = !1,
                    vv = [
                      ex > 0 ? e - 1 : -1,
                      ex < W - 1 ? e + 1 : -1,
                      e - W,
                      e + W < n ? e + W : -1,
                    ];
                  for (k = 0; k < 4; k++) {
                    var z = vv[k];
                    if (!(z < 0)) {
                      if (vis[z] === 1) {
                        abre++;
                        continue;
                      }
                      D[z] <= hard || d[z * 4 + 3] < 30
                        ? sm[z] || ((sm[z] = 1), cola.push(z))
                        : (orl = !0);
                    }
                  }
                  orl && ds.push(dE[e]);
                }
                var ar = cola.length,
                  per = ds.length + abre,
                  ancho = (2 * ar) / Math.max(1, per),
                  sale = !1;
                if (!(ar < 6 && F1)) {
                  ds.sort(function (a, b) {
                    return a - b;
                  });
                  var md = ds[ds.length >> 1] || 0,
                    dl = ds[Math.floor(ds.length * 0.12)] || 0,
                    dh = ds[Math.floor(ds.length * 0.88)] || 0,
                    rel = md / Math.max(1, ancho),
                    par = dh <= dl * 2 + 3,
                    B2 = pz[et[i]] || {};
                  if (
                    !(ar < 6 && dl > 4) &&
                    (usados === !0 || (auto && !F1 && ar < 40 && dl <= 4)
                      ? (sale = !0)
                      : F1
                        ? (sale =
                            auto &&
                            ar >= F1.t * F1.t * 1.5 &&
                            mxx - mn >= (F1.b - F1.a) * 0.7)
                        : abre && (abre > per * 0.06 || ancho <= 2 * gap + 2)
                          ? (sale = !0)
                          : auto && B2.letra
                            ? (sale = rel >= 0.09)
                            : auto &&
                              (sale =
                                par &&
                                rel >= (ncol <= 2 ? 0.16 : 0.3) &&
                                rel <= 2.2 &&
                                (ncol <= 2 || ar < n * 0.012)),
                    !sale &&
                      auto &&
                      ncol <= 2 &&
                      ar < n * 0.012 &&
                      dh <= Math.max(W, H) * 0.045 &&
                      dh <= dl * 2.6 + 3 &&
                      rel >= 0.16 &&
                      rel <= 5 &&
                      (sale = !0),
                    !sale &&
                      auto &&
                      !F1 &&
                      ar < n * 0.03 &&
                      B2.x1 - B2.x0 > (B2.y1 - B2.y0) * 2.2 &&
                      (B2.pend = B2.pend || []).push(cola),
                    auto &&
                      ar > 30 &&
                      dbg.push([
                        ex,
                        (i / W) | 0,
                        ar,
                        +rel.toFixed(2),
                        dl,
                        dh,
                        B2.letra ? 1 : 0,
                        sale ? 1 : 0,
                      ]),
                    sale)
                  )
                    for (k = 0; k < ar; k++) vis[cola[k]] = 1;
                }
              }
            (pz.forEach(function (b) {
              b &&
                b.pend &&
                b.pend.length >= 3 &&
                b.pend.forEach(function (c2) {
                  c2.forEach(function (p2) {
                    vis[p2] = 1;
                  });
                });
            }),
              (window.__estFondo = {
                hard: hard,
                ruido: ruido,
                ncol: ncol,
                gap: gap,
                som: nSom,
                huecos: dbg,
              }));
          }
          for (i = 0; i < n; i++) !vis[i] && D[i] <= soft2 && (vis[i] = 2);
          var quit = 0,
            dd = new Uint8ClampedArray(d);
          if (liso) {
            var dist2 = new Uint8Array(n);
            for (i = 0; i < n; i++)
              if (vis[i] !== 1) {
                for (
                  var ix = i % W, iy = (i / W) | 0, cer = 9, yy = -2;
                  yy <= 2;
                  yy++
                )
                  for (var xx = -2; xx <= 2; xx++) {
                    var nx = ix + xx,
                      ny = iy + yy;
                    nx < 0 ||
                      ny < 0 ||
                      nx >= W ||
                      ny >= H ||
                      (vis[ny * W + nx] === 1 &&
                        (cer = Math.min(
                          cer,
                          Math.max(Math.abs(xx), Math.abs(yy)),
                        )));
                  }
                dist2[i] = cer < 9 ? cer : 0;
              }
            for (i = 0; i < n; i++) {
              if (vis[i] === 1) {
                ((d[i * 4 + 3] = 0), quit++);
                continue;
              }
              if (dist2[i]) {
                var bx = i % W,
                  by = (i / W) | 0,
                  bd = D[i],
                  bp = i;
                for (yy = -3; yy <= 3; yy++)
                  for (xx = -3; xx <= 3; xx++)
                    if (
                      ((nx = bx + xx),
                      (ny = by + yy),
                      !(nx < 0 || ny < 0 || nx >= W || ny >= H))
                    ) {
                      var np = ny * W + nx;
                      vis[np] !== 1 && D[np] > bd && ((bd = D[np]), (bp = np));
                    }
                if (bd <= hard) {
                  d[i * 4 + 3] = 0;
                  continue;
                }
                var l0 = 0,
                  l1 = 0,
                  l2 = 0,
                  lw = 0;
                for (yy = -3; yy <= 3; yy++)
                  for (xx = -3; xx <= 3; xx++)
                    ((nx = bx + xx),
                      (ny = by + yy),
                      !(
                        nx < 0 ||
                        ny < 0 ||
                        nx >= W ||
                        ny >= H ||
                        vis[ny * W + nx] !== 1
                      ) &&
                        ((np = ny * W + nx),
                        (l0 += dd[np * 4]),
                        (l1 += dd[np * 4 + 1]),
                        (l2 += dd[np * 4 + 2]),
                        lw++));
                lw
                  ? ((l0 /= lw), (l1 /= lw), (l2 /= lw))
                  : ((l0 = bg[i * 3]),
                    (l1 = bg[i * 3 + 1]),
                    (l2 = bg[i * 3 + 2]));
                var f0 = dd[bp * 4] - l0,
                  f1 = dd[bp * 4 + 1] - l1,
                  f2 = dd[bp * 4 + 2] - l2,
                  den = f0 * f0 + f1 * f1 + f2 * f2,
                  al = den
                    ? ((dd[i * 4] - l0) * f0 +
                        (dd[i * 4 + 1] - l1) * f1 +
                        (dd[i * 4 + 2] - l2) * f2) /
                      den
                    : 1;
                ((al = al < 0 ? 0 : al > 1 ? 1 : al),
                  al < 0.93 &&
                    ((al = al < 0.08 ? 0 : al),
                    (d[i * 4] = dd[bp * 4]),
                    (d[i * 4 + 1] = dd[bp * 4 + 1]),
                    (d[i * 4 + 2] = dd[bp * 4 + 2]),
                    (d[i * 4 + 3] = dd[i * 4 + 3] * al)));
              }
            }
            var vs = new Uint8Array(n),
              maxA = Math.max(8, n * 25e-5);
            for (i = 0; i < n; i++)
              if (!(vs[i] || d[i * 4 + 3] < 8)) {
                var cm = [i],
                  ch = 0,
                  md2 = 0;
                for (vs[i] = 1; ch < cm.length;) {
                  var e2 = cm[ch++],
                    e3 = e2 % W;
                  for (D[e2] > md2 && (md2 = D[e2]), yy = -1; yy <= 1; yy++)
                    for (xx = -1; xx <= 1; xx++) {
                      var zx = e3 + xx,
                        zp = e2 + yy * W + xx;
                      zx < 0 ||
                        zx >= W ||
                        zp < 0 ||
                        zp >= n ||
                        vs[zp] ||
                        d[zp * 4 + 3] < 8 ||
                        ((vs[zp] = 1), cm.push(zp));
                    }
                }
                if (cm.length < maxA && (md2 < hard * 2.4 || cm.length < 5))
                  for (k = 0; k < cm.length; k++) d[cm[k] * 4 + 3] = 0;
              }
          }
          x.putImageData(id, 0, 0);
          var x0 = W,
            y0 = H,
            x1 = -1,
            y1 = -1,
            queda = 0;
          for (i = 0; i < n; i++)
            if (d[i * 4 + 3] > 12) {
              queda++;
              var px3 = i % W,
                py3 = (i / W) | 0;
              (px3 < x0 && (x0 = px3),
                px3 > x1 && (x1 = px3),
                py3 < y0 && (y0 = py3),
                py3 > y1 && (y1 = py3));
            }
          var esLiso = liso && quit > n * 0.02 && queda > n * 0.004;
          (x1 < 0 && ((x0 = 0), (y0 = 0), (x1 = W - 1), (y1 = H - 1)),
            (x0 = Math.max(0, x0 - 2)),
            (y0 = Math.max(0, y0 - 2)),
            (x1 = Math.min(W - 1, x1 + 2)),
            (y1 = Math.min(H - 1, y1 + 2)));
          var cw = x1 - x0 + 1,
            chh = y1 - y0 + 1,
            recorte = function (src) {
              var k3 = document.createElement("canvas");
              return (
                (k3.width = cw),
                (k3.height = chh),
                k3
                  .getContext("2d")
                  .drawImage(src, x0, y0, cw, chh, 0, 0, cw, chh),
                k3.toDataURL("image/png")
              );
            },
            oc = document.createElement("canvas");
          ((oc.width = W),
            (oc.height = H),
            oc.getContext("2d").drawImage(im, 0, 0, W, H),
            res({
              orig: esLiso ? recorte(oc) : orig,
              cut: esLiso ? recorte(c) : c.toDataURL("image/png"),
              liso: esLiso,
              share: share,
              huecos: !!usados,
              falso: !!F1,
            }));
        }),
          (im.onerror = function () {
            res(null);
          }),
          (im.src = url));
      });
    }
    var IA = {},
      IA_MODELO = "onnx-community/ormbg-ONNX",
      IA_FINO = "onnx-community/BiRefNet_lite-ONNX";
    function iaCargar(fino) {
      var ll = fino ? "f" : "n";
      return (
        IA[ll] ||
          ((IA[ll] = new Function("u", "return import(u)")(
            "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5",
          ).then(function (T) {
            T.env.allowLocalModels = !1;
            var m = fino ? IA_FINO : IA_MODELO;
            return Promise.all([
              T.AutoModel.from_pretrained(
                m,
                fino
                  ? { dtype: "fp16", device: "webgpu" }
                  : { dtype: "q8", device: "wasm" },
              ),
              T.AutoProcessor.from_pretrained(m),
            ]).then(function (a) {
              return { T: T, model: a[0], proc: a[1], fino: fino };
            });
          })),
          IA[ll].catch(function () {
            IA[ll] = null;
          })),
        IA[ll]
      );
    }
    var IAGPU = null;
    function iaGPU() {
      if (IAGPU) return IAGPU;
      var nv = navigator,
        red = nv.connection || {};
      return (
        (IAGPU =
          !nv.gpu ||
          /Android|iPhone|iPad|Mobi/i.test(nv.userAgent) ||
          nv.maxTouchPoints > 1 ||
          red.saveData ||
          (nv.deviceMemory && nv.deviceMemory < 8)
            ? Promise.resolve(!1)
            : nv.gpu
                .requestAdapter()
                .then(function (a) {
                  return !!a && a.features.has("shader-f16");
                })
                .catch(function () {
                  return !1;
                })),
        IAGPU
      );
    }
    function quitarIA(url) {
      return iaGPU().then(function (g) {
        return g
          ? iaCorrer(url, !0).catch(function () {
              return ((IAGPU = Promise.resolve(!1)), iaCorrer(url, !1));
            })
          : iaCorrer(url, !1);
      });
    }
    function iaCorrer(url, fino) {
      return iaCargar(fino).then(function (k) {
        return k.T.RawImage.fromURL(url).then(function (image) {
          return k
            .proc(image)
            .then(function (inp) {
              var nm =
                  ((k.model.sessions &&
                    k.model.sessions.model &&
                    k.model.sessions.model.inputNames) ||
                    [])[0] || "pixel_values",
                a = {};
              return ((a[nm] = inp.pixel_values), k.model(a));
            })
            .then(function (out) {
              var ten = out[Object.keys(out)[0]][0];
              return (
                k.fino && (ten = ten.sigmoid()),
                k.T.RawImage.fromTensor(ten.mul(255).to("uint8")).resize(
                  image.width,
                  image.height,
                )
              );
            })
            .then(function (mask) {
              var W = image.width,
                H = image.height,
                c = document.createElement("canvas");
              ((c.width = W), (c.height = H));
              var x = c.getContext("2d");
              x.drawImage(image.toCanvas(), 0, 0);
              var id = x.getImageData(0, 0, W, H),
                d = id.data,
                m = mask.data,
                n = W * H,
                i,
                j,
                A = new Float32Array(n),
                mx = 0;
              for (i = 0; i < n; i++) m[i] > mx && (mx = m[i]);
              if (mx < 90) throw new Error("vacio");
              for (i = 0; i < n; i++) {
                var v = ((m[i] / mx) * 255 - 38) / 178;
                A[i] = v <= 0 ? 0 : v >= 1 ? 1 : v;
              }
              var et = new Int32Array(n),
                tam = [0],
                q = new Int32Array(n);
              for (i = 0; i < n; i++)
                if (!(et[i] || A[i] < 0.15)) {
                  var id2 = tam.length,
                    qh = 0,
                    qt = 0;
                  for (q[qt++] = i, et[i] = id2; qh < qt;) {
                    var e = q[qh++],
                      ex = e % W;
                    (ex > 0 &&
                      !et[e - 1] &&
                      A[e - 1] >= 0.15 &&
                      ((et[e - 1] = id2), (q[qt++] = e - 1)),
                      ex < W - 1 &&
                        !et[e + 1] &&
                        A[e + 1] >= 0.15 &&
                        ((et[e + 1] = id2), (q[qt++] = e + 1)),
                      e >= W &&
                        !et[e - W] &&
                        A[e - W] >= 0.15 &&
                        ((et[e - W] = id2), (q[qt++] = e - W)),
                      e < n - W &&
                        !et[e + W] &&
                        A[e + W] >= 0.15 &&
                        ((et[e + W] = id2), (q[qt++] = e + W)));
                  }
                  tam[id2] = qt;
                }
              var gr = 0;
              for (
                tam.forEach(function (t2) {
                  t2 > gr && (gr = t2);
                }),
                  i = 0;
                i < n;
                i++
              )
                ((A[i] < 0.15 && !et[i] && A[i] < 0.05) ||
                  (et[i] && tam[et[i]] < gr * 0.015)) &&
                  (A[i] = 0);
              var R = Math.max(3, Math.round(Math.max(W, H) / 220)),
                sol = new Uint8Array(n);
              for (i = 0; i < n; i++) sol[i] = A[i] > 0.96 ? 1 : 0;
              var o2 = new Uint8ClampedArray(d);
              for (i = 0; i < n; i++)
                if (!(A[i] <= 0 || A[i] > 0.96)) {
                  for (
                    var px = i % W,
                      py = (i / W) | 0,
                      sr = 0,
                      sg = 0,
                      sb = 0,
                      sw = 0,
                      dy = -R;
                    dy <= R;
                    dy++
                  ) {
                    var y2 = py + dy;
                    if (!(y2 < 0 || y2 >= H))
                      for (var dx = -R; dx <= R; dx++) {
                        var x2 = px + dx;
                        if (
                          !(x2 < 0 || x2 >= W) &&
                          ((j = y2 * W + x2), !!sol[j])
                        ) {
                          var w = 1 / (1 + dx * dx + dy * dy);
                          ((sr += o2[j * 4] * w),
                            (sg += o2[j * 4 + 1] * w),
                            (sb += o2[j * 4 + 2] * w),
                            (sw += w));
                        }
                      }
                  }
                  if (sw) {
                    var t = 1 - A[i];
                    ((t = Math.min(1, t * 1.4)),
                      (d[i * 4] = o2[i * 4] * (1 - t) + (sr / sw) * t),
                      (d[i * 4 + 1] = o2[i * 4 + 1] * (1 - t) + (sg / sw) * t),
                      (d[i * 4 + 2] = o2[i * 4 + 2] * (1 - t) + (sb / sw) * t));
                  }
                }
              var x0 = W,
                y0 = H,
                x1 = -1,
                y1 = -1;
              for (i = 0; i < n; i++) {
                var al = d[i * 4 + 3] * A[i];
                ((d[i * 4 + 3] = al),
                  al > 12 &&
                    ((px = i % W),
                    (py = (i / W) | 0),
                    px < x0 && (x0 = px),
                    px > x1 && (x1 = px),
                    py < y0 && (y0 = py),
                    py > y1 && (y1 = py)));
              }
              if (x1 < 0) throw new Error("vacio");
              (x.putImageData(id, 0, 0),
                (x0 = Math.max(0, x0 - 2)),
                (y0 = Math.max(0, y0 - 2)),
                (x1 = Math.min(W - 1, x1 + 2)),
                (y1 = Math.min(H - 1, y1 + 2)));
              var k2 = document.createElement("canvas");
              return (
                (k2.width = x1 - x0 + 1),
                (k2.height = y1 - y0 + 1),
                k2
                  .getContext("2d")
                  .drawImage(
                    c,
                    x0,
                    y0,
                    k2.width,
                    k2.height,
                    0,
                    0,
                    k2.width,
                    k2.height,
                  ),
                k2.toDataURL("image/png")
              );
            });
        });
      });
    }
    function ocupado(on, t) {
      var e = $(".est-ia", root);
      e && ((e.hidden = !on), t && (e.textContent = t));
    }
    var ANA = {};
    function analizar(o) {
      var src = o.getSrc ? o.getSrc() : null;
      if (!src) return null;
      if (ANA[src]) return ANA[src];
      var el = o.getElement(),
        N = 180,
        sc =
          N /
          Math.max(el.naturalWidth || el.width, el.naturalHeight || el.height),
        W = Math.max(1, Math.round((el.naturalWidth || el.width) * sc)),
        H = Math.max(1, Math.round((el.naturalHeight || el.height) * sc)),
        c = document.createElement("canvas");
      ((c.width = W), (c.height = H));
      var x = c.getContext("2d");
      x.drawImage(el, 0, 0, W, H);
      var d = x.getImageData(0, 0, W, H).data,
        bins = {},
        op = 0,
        bordes = 0,
        i,
        Ls = new Float32Array(W * H);
      for (i = 0; i < W * H; i++) {
        if (d[i * 4 + 3] < 128) {
          Ls[i] = -1;
          continue;
        }
        op++;
        var k =
          (d[i * 4] >> 5) +
          "_" +
          (d[i * 4 + 1] >> 5) +
          "_" +
          (d[i * 4 + 2] >> 5);
        ((bins[k] = (bins[k] || 0) + 1),
          (Ls[i] =
            0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]));
      }
      for (i = 0; i < W * H; i++)
        if (!(Ls[i] < 0)) {
          var px = i % W;
          (px < W - 1 &&
            Ls[i + 1] >= 0 &&
            Math.abs(Ls[i] - Ls[i + 1]) > 45 &&
            bordes++,
            i + W < W * H &&
              Ls[i + W] >= 0 &&
              Math.abs(Ls[i] - Ls[i + W]) > 45 &&
              bordes++);
        }
      var colores = 0,
        sueltos = 0;
      for (var k2 in bins)
        bins[k2] >= op * 0.015 ? colores++ : (sueltos += bins[k2]);
      return (
        (ANA[src] = {
          colores: colores,
          degradado: op ? sueltos / op : 0,
          detalle: op ? bordes / op : 0,
        }),
        ANA[src]
      );
    }
    function revisarBordado(o) {
      var m = [],
        cm = cmOf(o);
      if (o.type === "i-text") {
        var hcm = (o.fontSize * o.scaleY * 0.7) / pxPorCm(vistaDe(o)),
          script = /Caveat|Pacifico|Dancing Script/.test(o.fontFamily),
          min = script ? BOR_LETRA_MIN_SCRIPT : BOR_LETRA_MIN;
        return (
          hcm < min &&
            m.push(
              "Las letras miden " +
                hcm.toFixed(1) +
                " cm de alto: para bordar necesitan al menos " +
                min +
                " cm" +
                (script ? " (letra cursiva)" : "") +
                ".",
            ),
          m
        );
      }
      var a = analizar(o);
      if (!a) return m;
      (a.degradado > 0.22 || a.colores > BOR_MAX_COLORES) &&
        m.push(
          "Tiene " +
            (a.degradado > 0.22
              ? "degradados o sombras (como una foto)"
              : a.colores + " colores") +
            ". El bordado necesita colores planos, m\xE1ximo " +
            BOR_MAX_COLORES +
            " colores de hilo.",
        );
      var fino = a.detalle * (180 / Math.max(cm, 1));
      return (
        fino > 3.2 &&
          m.push(
            "Tiene detalles o letras muy peque\xF1os para este tama\xF1o. Agr\xE1ndalo o usa un dise\xF1o m\xE1s simple.",
          ),
        m
      );
    }
    function saveView() {
      S.cargando || (S.states[S.view] = canvas.getObjects().slice());
    }
    function loadView(v, dir) {
      (saveView(),
        canvas.discardActiveObject(),
        cargarVista(v).then(function () {
          mostrarVista(v, dir);
        }));
    }
    function mostrarVista(v, dir) {
      (canvas.remove.apply(canvas, canvas.getObjects()),
        (S.view = v),
        pintarBase(v),
        (S.states[v] || []).forEach(function (o) {
          canvas.add(o);
        }),
        canvas.requestRenderAll(),
        $$(".est-views button", root).forEach(function (b) {
          b.classList.toggle("on", b.dataset.v === v);
        }),
        $$(".est-viewname", root).forEach(function (e) {
          e.textContent = NOMBRE[v];
        }),
        dir &&
          (stage.classList.remove("gira-izq", "gira-der"),
          stage.offsetWidth,
          stage.classList.add(dir > 0 ? "gira-der" : "gira-izq")),
        panel());
    }
    function rotar(d) {
      var i = ORDER.indexOf(S.view);
      loadView(ORDER[(i + d + ORDER.length) % ORDER.length], d);
    }
    ($$(".est-views button", root).forEach(function (b) {
      b.onclick = function () {
        loadView(b.dataset.v);
      };
    }),
      ($(".est-rot-izq", root).onclick = function () {
        rotar(-1);
      }),
      ($(".est-rot-der", root).onclick = function () {
        rotar(1);
      }));
    var sx = null;
    (stage.addEventListener(
      "touchstart",
      function (e) {
        canvas.getActiveObject() || (sx = e.touches[0].clientX);
      },
      { passive: !0 },
    ),
      stage.addEventListener("touchend", function (e) {
        if (sx != null) {
          var dx = e.changedTouches[0].clientX - sx;
          ((sx = null),
            Math.abs(dx) > 60 &&
              !canvas.getActiveObject() &&
              rotar(dx < 0 ? 1 : -1));
        }
      }));
    function setColor(c) {
      ((S.color = c),
        pintarBase(S.view),
        $$(".est-colorname,.est-colorname2", root).forEach(function (e) {
          e.textContent = c.name;
        }),
        $$(".est-swatches button", root).forEach(function (b) {
          b.classList.toggle("on", b.dataset.n === c.name);
        }),
        window.__estListo && resumen());
    }
    (($(".est-swatches", root).innerHTML = CFG.colors
      .map(function (c) {
        return (
          '<button type="button" title="' +
          esc(c.name) +
          '" aria-label="' +
          esc(c.name) +
          '" data-n="' +
          esc(c.name) +
          '" style="background:' +
          c.hex +
          '"' +
          (c.jasp ? ' class="jasp"' : "") +
          "></button>"
        );
      })
      .join("")),
      $$(".est-swatches button", root).forEach(function (b) {
        b.onclick = function () {
          setColor(
            CFG.colors.find(function (c) {
              return c.name === b.dataset.n;
            }),
          );
        };
      }));
    var tallas = [];
    function tallaDe(t) {
      return t === "XXL" ? "2XL" : t;
    }
    function ponerTallas() {
      var vs = P().variants,
        b0 = vs[0].price;
      ((tallas = vs.map(function (v) {
        return v.option2;
      })),
        tallas.indexOf(S.talla) < 0 &&
          ((S.tallaOk = !1),
          (S.talla = tallas[Math.min(3, tallas.length - 1)])),
        ($(".est-tallas", sum).innerHTML = vs
          .map(function (v) {
            var x = v.price - b0;
            return (
              '<button type="button" data-x="' +
              esc(v.option2) +
              '">' +
              esc(v.option2) +
              (x > 0 ? "<small>+" + money(x / 100) + "</small>" : "") +
              "</button>"
            );
          })
          .join("")),
        $$(".est-tallas button", sum).forEach(function (b) {
          b.onclick = function () {
            ((S.talla = b.dataset.x),
              (S.tallaOk = !0),
              $(".est-tallas", sum).classList.remove("falta"),
              ($(".est-error", sum).textContent = ""),
              marcar(),
              resumen(),
              window.__estMarcaGuia && window.__estMarcaGuia());
          };
        }),
        marcar());
    }
    function marcar() {
      $$(".est-tallas button", sum).forEach(function (b) {
        b.classList.toggle("on", !!S.tallaOk && b.dataset.x === S.talla);
      });
    }
    ponerTallas();
    function variante() {
      return P().variants.find(function (v) {
        return v.option2 === S.talla;
      });
    }
    function colocar(o, tec) {
      var V = vistasP()[S.view].area || [0.3, 0.27, 0.7, 0.72],
        cx = ((V[0] + V[2]) / 2) * SIZE,
        cy = ((V[1] + V[3]) / 2) * SIZE;
      if (esJog()) {
        var p0 = posV(S.view)[S.view === "espalda" ? 1 : 0];
        ((cx = p0[1] * SIZE), (cy = p0[2] * SIZE));
      }
      var cm =
          o.type === "i-text"
            ? Math.min(
                S.view === "derecha" || S.view === "izquierda" ? 9 : 14,
                defCm(),
              )
            : S.view === "espalda" && !esJog()
              ? o.lib
                ? grandeOk(o)
                  ? grandeCm()
                  : defCm()
                : Math.min(18, maxV("espalda"))
              : defCm(),
        s = (cm * pxPorCm()) / Math.max(o.width, o.height);
      o.set({
        left: cx,
        top: cy,
        originX: "center",
        originY: "center",
        scaleX: s,
        scaleY: s,
      });
      var mio = o.getScaledHeight() / 2,
        abajo = 0;
      (canvas.getObjects().forEach(function (q) {
        var r = q.getBoundingRect(!0, !0);
        cy + mio > r.top &&
          cy - mio < r.top + r.height &&
          Math.abs(q.left - cx) < (r.width + o.getScaledWidth()) / 2 &&
          (abajo = Math.max(abajo, r.top + r.height));
      }),
        abajo &&
          o.set({
            top:
              abajo + mio + 8 < V[3] * SIZE
                ? abajo + mio + 8
                : Math.min(V[3] * SIZE, cy + 34),
          }),
        (o.tecnica = tec || "estampado"));
      var h = $(".est-hint", root);
      (h && h.classList.add("off"),
        canvas.add(o),
        canvas.setActiveObject(o),
        saveView(),
        panel(),
        resumen());
    }
    ($(".est-subir input", root).addEventListener("change", function (e) {
      ([].slice.call(e.target.files).forEach(function (f) {
        if (f.size > 15 * 1024 * 1024) {
          alert(f.name + ": m\xE1ximo 15 MB");
          return;
        }
        var rd = new FileReader();
        ((rd.onload = function () {
          procesar(rd.result, 34).then(function (pr) {
            if (pr) {
              var x = {
                f: f,
                url: pr.orig,
                cut: pr.cut,
                liso: pr.liso,
                ya: pr.ya,
                huecosAuto: !!pr.huecos,
                falso: !!pr.falso,
              };
              (S.files.push(x), bandeja(), ponerImagen(x));
            }
          });
        }),
          rd.readAsDataURL(f));
      }),
        (e.target.value = ""));
    }),
      ($(".est-texto", root).onclick = function () {
        var q = rgb(colorVista().hex),
          t = new fabric.IText("TU TEXTO", {
            fontFamily: "Anton",
            fontSize: 64,
            fill:
              0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2] > 0.6
                ? "#111111"
                : "#ffffff",
            textAlign: "center",
          });
        ((t.nombre = "Texto"), colocar(t, "estampado"));
      }));
    var LIB = CFG.lib || [],
      LIBIMG = {},
      libT = 0;
    (function () {
      var h = new Date(),
        m = h.getMonth(),
        temp = m === 10 || (m === 11 && h.getDate() < 25),
        i = LIB.findIndex(function (t) {
          return t.t === "Navidad";
        });
      !temp && i >= 0 && LIB.push(LIB.splice(i, 1)[0]);
    })();
    function libHoja(i) {
      return (
        LIBIMG[i] ||
          (LIBIMG[i] = new Promise(function (res, rej) {
            var im = new Image();
            ((im.crossOrigin = "anonymous"),
              (im.onload = function () {
                res(im);
              }),
              (im.onerror = function () {
                ((LIBIMG[i] = null), rej());
              }),
              (im.src = LIB[i].img));
          })),
        LIBIMG[i]
      );
    }
    function libMini(img, r) {
      var AW = 3e3,
        AH =
          (
            LIB.find(function (g) {
              return g.img === img;
            }) || {}
          ).h || 1200,
        w = r[2],
        h = r[3];
      return (
        "inset:auto;top:50%;left:50%;transform:translate(-50%,-50%);aspect-ratio:" +
        w +
        "/" +
        h +
        ";" +
        (w >= h
          ? "width:calc(100% - 12px);height:auto"
          : "height:calc(100% - 12px);width:auto") +
        ";background-image:url('" +
        img +
        "');background-size:" +
        ((AW / w) * 100).toFixed(2) +
        "% " +
        ((AH / h) * 100).toFixed(2) +
        "%;background-position:" +
        (AW > w ? ((r[0] / (AW - w)) * 100).toFixed(3) : 0) +
        "% " +
        (AH > h ? ((r[1] / (AH - h)) * 100).toFixed(3) : 0) +
        "%"
      );
    }
    function libPintar() {
      var w = $(".est-lib", root);
      if (!(!w || !LIB.length)) {
        var g = LIB[libT];
        (($(".est-lib-tabs", w).innerHTML = LIB.map(function (t, i) {
          return (
            '<button type="button" data-i="' +
            i +
            '"' +
            (i === libT
              ? ' class="on" aria-pressed="true"'
              : ' aria-pressed="false"') +
            ">" +
            esc(t.t) +
            "</button>"
          );
        }).join("")),
          ($(".est-lib-grid", w).innerHTML = g.d
            .map(function (d, k) {
              return (
                '<button type="button" data-k="' +
                k +
                '"' +
                (d.o ? ' class="osc"' : "") +
                ' title="' +
                esc(d.id + " \xB7 " + d.n) +
                '" aria-label="Poner ' +
                esc(d.n) +
                '"><i style="' +
                libMini(g.img, d.r) +
                '"></i><span>' +
                esc(d.id) +
                "</span></button>"
              );
            })
            .join("")),
          $$(".est-lib-tabs button", w).forEach(function (b) {
            b.onclick = function () {
              ((libT = +b.dataset.i), libPintar());
            };
          }),
          $$(".est-lib-grid button", w).forEach(function (b) {
            b.onclick = function () {
              libPoner(libT, +b.dataset.k);
            };
          }));
      }
    }
    var TINTA = { auto: ["#17140f", "#f3ead7"] };
    function lumi(h) {
      var q = rgb(h);
      return 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2];
    }
    function esTin(o) {
      return !!o && /^DTIN/.test(o.lib || "");
    }
    function fondoDe(v) {
      return v === "derecha" || v === "izquierda"
        ? colorDe(v === "derecha" ? "mangaD" : "mangaI")
        : S.color;
    }
    function tintar(o, v) {
      var g = lumi(fondoDe(v || S.view).hex),
        t =
          o.tinta && (o.fija || Math.abs(lumi(o.tinta) - g) > 0.3)
            ? o.tinta
            : TINTA.auto[g < 0.45 ? 1 : 0],
        id = o.lib + (lumi(t) > g ? "N" : ""),
        k = id + t;
      if (o._tk === k) return Promise.resolve(!1);
      ((o._tk = k), (o._tv = t), (o._tid = id));
      var ti = -1,
        d = null;
      return (
        LIB.forEach(function (q, i) {
          q.d.forEach(function (w) {
            w.id === id && ((ti = i), (d = w));
          });
        }),
        d
          ? libHoja(ti)
              .then(function (im) {
                var c = document.createElement("canvas"),
                  x = c.getContext("2d");
                return (
                  (c.width = d.r[2]),
                  (c.height = d.r[3]),
                  x.drawImage(
                    im,
                    d.r[0],
                    d.r[1],
                    d.r[2],
                    d.r[3],
                    0,
                    0,
                    d.r[2],
                    d.r[3],
                  ),
                  (x.globalCompositeOperation = "source-in"),
                  (x.fillStyle = t),
                  x.fillRect(0, 0, c.width, c.height),
                  new Promise(function (ok) {
                    if (o._tk !== k) return ok(!1);
                    var a = o.scaleX,
                      b = o.scaleY;
                    o.setSrc(c.toDataURL("image/png"), function () {
                      (o.set({ scaleX: a, scaleY: b }),
                        (o.dirty = !0),
                        o.setCoords(),
                        ok(!0));
                    });
                  })
                );
              })
              .catch(function () {
                return ((o._tk = null), !1);
              })
          : Promise.resolve(!1)
      );
    }
    function retintar() {
      var ps = [];
      return (
        ORDER.forEach(function (v) {
          (v === S.view ? canvas.getObjects() : S.states[v] || []).forEach(
            function (o) {
              esTin(o) && ps.push(tintar(o, v));
            },
          );
        }),
        Promise.all(ps).then(function (r) {
          return r.some(Boolean) ? (canvas.requestRenderAll(), !0) : !1;
        })
      );
    }
    function libPoner(ti, k) {
      var g = LIB[ti],
        d = g.d[k],
        nota = $(".est-lib-nota", root);
      libHoja(ti)
        .then(function (im) {
          var c = document.createElement("canvas");
          ((c.width = d.r[2]),
            (c.height = d.r[3]),
            c
              .getContext("2d")
              .drawImage(
                im,
                d.r[0],
                d.r[1],
                d.r[2],
                d.r[3],
                0,
                0,
                d.r[2],
                d.r[3],
              ),
            fabric.Image.fromURL(c.toDataURL("image/png"), function (img) {
              if (
                ((img.lib = /^DTIN/.test(d.id) ? d.id.replace(/N$/, "") : d.id),
                (img.nombre = img.lib + " \xB7 " + d.n),
                esTin(img))
              ) {
                tintar(img).then(function () {
                  colocar(img, "estampado");
                });
                return;
              }
              (colocar(img, "estampado"),
                nota &&
                  (nota.textContent =
                    d.id +
                    " \xB7 " +
                    d.n +
                    (d.o
                      ? " \u2014 es un dise\xF1o de trazo claro: se ve mejor en un hoodie oscuro."
                      : "")));
            }));
        })
        .catch(function () {
          nota &&
            (nota.textContent =
              "No pudimos cargar ese dise\xF1o. Revisa tu conexi\xF3n e int\xE9ntalo otra vez.");
        });
    }
    (function () {
      var b = $(".est-libbtn", root),
        w = $(".est-lib", root);
      if (!(!b || !w)) {
        if (!LIB.length) {
          b.hidden = !0;
          return;
        }
        b.onclick = function () {
          ((w.hidden = !w.hidden),
            b.setAttribute("aria-expanded", String(!w.hidden)),
            w.hidden || libPintar());
        };
      }
    })();
    function bandeja() {
      var w = $(".est-traywrap", root);
      ((w.hidden = !S.files.length),
        ($(".est-tray", root).innerHTML = S.files
          .map(function (x, i) {
            return (
              '<button type="button" data-i="' +
              i +
              '" aria-label="Poner ' +
              esc(x.f.name) +
              '"><img src="' +
              (x.liso ? x.cut : x.ia || x.url) +
              '" alt=""></button>'
            );
          })
          .join("")),
        $$(".est-tray button", root).forEach(function (b) {
          b.onclick = function () {
            ponerImagen(S.files[+b.dataset.i]);
          };
        }));
    }
    function ponerImagen(x) {
      var foto = !x.liso && !x.ya,
        sin = !!x.liso || foto;
      fabric.Image.fromURL(x.liso ? x.cut : x.ia || x.url, function (img) {
        ((img.nombre = x.f.name),
          (img.archivo = x),
          (img.sinFondo = sin),
          (img.metodo = foto ? "ia" : "color"),
          (img.tol = 34),
          (img.huecos = !!x.huecosAuto),
          colocar(img, "estampado"),
          avisoFondo(
            x.ya
              ? "Tu imagen ya viene sin fondo."
              : x.falso
                ? "Tu imagen tra\xEDa cuadritos pintados de \xABtransparente\xBB. Se los quitamos."
                : x.liso
                  ? "Le quitamos el fondo. \xBFQued\xF3 algo blanco o se borr\xF3 de m\xE1s? Arr\xE9glalo con \xABRetocar\xBB, o d\xE9jalo as\xED: nuestro dise\xF1ador lo limpia antes de producir."
                  : x.ia
                    ? "Fondo quitado con IA."
                    : "",
          ),
          foto && !x.ia && aplicarFondo(img));
      });
    }
    function avisoFondo(t) {
      var e = $(".est-fondo-aviso", root);
      e && (e.textContent = t);
    }
    function aplicarFondo(o) {
      var x = o.archivo;
      if (x) {
        var hacer = function (url) {
          var sx2 = o.scaleX,
            sy2 = o.scaleY;
          o.setSrc(url, function () {
            (o.set({ scaleX: sx2, scaleY: sy2 }),
              o.setCoords(),
              canvas.requestRenderAll(),
              saveView(),
              panel(),
              resumen());
          });
        };
        if (!o.sinFondo) {
          hacer(x.url);
          return;
        }
        if (o.metodo === "ia") {
          if (x.ia) {
            hacer(x.ia);
            return;
          }
          if (x.iaP) return;
          (ocupado(
            !0,
            "\u2702\uFE0F Quitando el fondo de tu foto\u2026 unos segundos",
          ),
            (x.iaP = quitarIA(x.url)
              .then(function (u) {
                ((x.ia = u), (x.iaP = null), ocupado(!1), bandeja());
                var todos = canvas.getObjects().slice();
                (Object.keys(S.states).forEach(function (v) {
                  (S.states[v] || []).forEach(function (q) {
                    todos.indexOf(q) < 0 && todos.push(q);
                  });
                }),
                  todos.forEach(function (q) {
                    if (q.archivo === x && q.sinFondo && q.metodo === "ia") {
                      var s1 = q.scaleX,
                        s2 = q.scaleY;
                      q.setSrc(u, function () {
                        (q.set({ scaleX: s1, scaleY: s2 }),
                          q.setCoords(),
                          canvas.requestRenderAll(),
                          saveView(),
                          panel(),
                          resumen());
                      });
                    }
                  }),
                  avisoFondo(
                    "Fondo quitado con IA. Si prefieres la foto completa, toca \xABCon fondo\xBB.",
                  ));
              })
              .catch(function () {
                ((x.iaP = null),
                  ocupado(!1),
                  (o.metodo = "color"),
                  avisoFondo(
                    "No pudimos usar el recorte con IA en este dispositivo. Probamos el recorte por color: ajusta la sensibilidad.",
                  ),
                  aplicarFondo(o));
              })));
          return;
        }
        if (o.tol === 34 && !!o.huecos == !!x.huecosAuto && x.cut && x.liso) {
          hacer(x.cut);
          return;
        }
        procesar(x.url, o.tol, o.huecos ? !0 : void 0).then(function (pr) {
          pr && hacer(pr.cut);
        });
      }
    }
    (($(".est-girar", root).onclick = function () {
      var o = canvas.getActiveObject();
      o &&
        (o.rotate(((o.angle || 0) + 15) % 360),
        o.setCoords(),
        canvas.requestRenderAll(),
        saveView(),
        panel(),
        resumen());
    }),
      ($(".est-limpiar", root).onclick = function () {
        (canvas.discardActiveObject(),
          canvas.remove.apply(canvas, canvas.getObjects()),
          saveView(),
          panel(),
          resumen());
      }));
    var rango = $(".est-rango", root);
    function panel() {
      var o = canvas.getActiveObject(),
        p = $(".est-sel", root);
      if (!o) {
        p.hidden = !0;
        return;
      }
      ((p.hidden = !1),
        $$(".est-tec button", p).forEach(function (b) {
          b.classList.toggle("on", b.dataset.t === o.tecnica);
        }));
      var cm = cmOf(o),
        lim = tope(o, S.view),
        av0 = limite(o, S.view, cm);
      ((rango.max = lim),
        (rango.value = Math.min(cm, lim)),
        ($(".est-cm", p).textContent = cm.toFixed(1) + " cm"));
      var esTxt = o.type === "i-text";
      (($(".est-txtops", p).hidden = !esTxt),
        esTxt &&
          (($(".est-font", p).value = o.fontFamily),
          ($(".est-tcolor", p).value = o.fill)));
      var esImg = o.type === "image" && !!o.archivo,
        fz = $(".est-fondo", p);
      if (((fz.hidden = !esImg), esImg)) {
        $$(".est-fondo-seg button", p).forEach(function (b) {
          b.classList.toggle("on", (b.dataset.f === "sin") == !!o.sinFondo);
        });
        var porColor = o.sinFondo && o.metodo !== "ia";
        (($(".est-tol", p).value = o.tol || 34),
          ($(".est-tolwrap", p).hidden = !porColor),
          ($(".est-huecos", p).checked = !!o.huecos),
          ($(".est-huecoswrap", p).hidden = !porColor));
        var mb = $(".est-metodo", p);
        mb &&
          ((mb.hidden = !o.sinFondo),
          (mb.textContent =
            o.metodo === "ia"
              ? "\xBFEs un logo de fondo liso? Recortar por color"
              : "\xBFNo qued\xF3 bien? Recortar con IA (para fotos)"));
      }
      var bz = $(".est-bordado", p),
        msgs = o.tecnica === "bordado" ? revisarBordado(o) : [];
      if (((bz.hidden = o.tecnica !== "bordado"), o.tecnica === "bordado")) {
        var a = esImg ? analizar(o) : null;
        (($(".est-bor-info", p).textContent = esTxt
          ? "Texto bordado: m\xEDnimo " +
            BOR_LETRA_MIN +
            " cm de alto (" +
            BOR_LETRA_MIN_SCRIPT +
            " cm en cursiva)."
          : a
            ? "Colores de hilo estimados: " +
              Math.max(1, a.colores) +
              " de " +
              BOR_MAX_COLORES +
              " como m\xE1ximo."
            : ""),
          ($(".est-bor-no", p).hidden = !msgs.length),
          ($(".est-bor-msg", p).innerHTML = msgs
            .map(function (t) {
              return "<li>" + esc(t) + "</li>";
            })
            .join("")));
      }
      $(".est-aviso", p).textContent = av0 ? av0[1] : "";
    }
    (rango.addEventListener("input", function () {
      var o = canvas.getActiveObject();
      if (o) {
        var s =
          (parseFloat(rango.value) * pxPorCm()) / Math.max(o.width, o.height);
        (o.set({ scaleX: s, scaleY: s }),
          o.setCoords(),
          canvas.requestRenderAll(),
          panel(),
          resumen());
      }
    }),
      $$(".est-fondo-seg button", root).forEach(function (b) {
        b.onclick = function () {
          var o = canvas.getActiveObject();
          !o ||
            !o.archivo ||
            ((o.sinFondo = b.dataset.f === "sin"),
            aplicarFondo(o),
            avisoFondo(
              o.sinFondo
                ? "Fondo quitado. Si qued\xF3 algo blanco o se borr\xF3 de m\xE1s, usa \xABRetocar\xBB. Si no te sale, d\xE9jalo as\xED: nuestro dise\xF1ador lo limpia."
                : "",
            ));
        };
      }),
      (function () {
        var mb = $(".est-metodo", root);
        mb &&
          (mb.onclick = function () {
            var o = canvas.getActiveObject();
            !o ||
              !o.archivo ||
              ((o.metodo = o.metodo === "ia" ? "color" : "ia"),
              (o.sinFondo = !0),
              avisoFondo(""),
              aplicarFondo(o),
              panel());
          });
      })(),
      $(".est-huecos", root).addEventListener("change", function (e) {
        var o = canvas.getActiveObject();
        !o || !o.archivo || ((o.huecos = e.target.checked), aplicarFondo(o));
      }));
    var tolT = null;
    ($(".est-tol", root).addEventListener("input", function (e) {
      var o = canvas.getActiveObject();
      !o ||
        !o.archivo ||
        ((o.tol = +e.target.value),
        clearTimeout(tolT),
        (tolT = setTimeout(function () {
          aplicarFondo(o);
        }, 160)));
    }),
      (function () {
        var fz = $(".est-fondo", root);
        if (!fz) return;
        var bt = document.createElement("button");
        ((bt.type = "button"),
          (bt.className = "lnk est-borrador"),
          (bt.textContent = "\u2728 Retocar: quita o devuelve partes"),
          fz.insertBefore(bt, $(".est-fondo-aviso", fz)));
        var st = document.createElement("style");
        ((st.textContent =
          "#est-bor{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:rgba(6,20,23,.86);padding:12px}#est-bor.on{display:flex}#est-bor .bx{background:#0f2e33;color:#f6f0e4;border:2px solid #d6ff3d;border-radius:20px;padding:16px;width:min(560px,100%);max-height:100%;overflow:auto;font:500 14px Manrope,sans-serif}#est-bor h3{font:400 26px Anton,sans-serif;text-transform:uppercase;margin:0 0 4px;color:#f6f0e4}#est-bor .n{margin:0 0 10px;color:#b9c9c6;font-size:13px}#est-bor .lz{display:flex!important;justify-content:center;border-radius:14px;padding:8px;background:#e9e4d8 conic-gradient(#cfc9bb 25%,transparent 0 50%,#cfc9bb 0 75%,transparent 0) 0 0/22px 22px}#est-bor canvas{display:block;max-width:100%;max-height:52vh;touch-action:none;cursor:crosshair}#est-bor .tm{display:flex;align-items:center;gap:10px;margin:12px 0;font-weight:700}#est-bor .tm input{flex:1;accent-color:#d6ff3d}#est-bor .md{display:flex;gap:6px;margin:8px 0 10px}#est-bor .md button{flex:1;min-height:44px;border-radius:12px;border:2px solid rgba(246,240,228,.4);background:transparent;color:#f6f0e4;font:800 13px/1.2 Manrope,sans-serif;cursor:pointer;padding:6px}#est-bor .md .on{background:#f6f0e4;border-color:#f6f0e4;color:#0f2e33}#est-bor .tm[hidden]{visibility:hidden}#est-bor .md [hidden]{display:none}#est-bor .bt{display:flex;flex-wrap:wrap;gap:8px}#est-bor .bt button{flex:1 1 120px;min-height:44px;border-radius:999px;border:2px solid rgba(246,240,228,.4);background:transparent;color:#f6f0e4;font:800 13px Manrope,sans-serif;cursor:pointer;padding:8px 12px}#est-bor .bt .ok{background:#d6ff3d;border-color:#d6ff3d;color:#0f2e33}#est-bor .bt button:focus-visible{outline:3px solid #ff5a36;outline-offset:2px}"),
          document.head.appendChild(st));
        var M = document.createElement("div");
        ((M.id = "est-bor"),
          M.setAttribute("role", "dialog"),
          M.setAttribute("aria-modal", "true"),
          M.setAttribute("aria-label", "Borrador"),
          (M.innerHTML =
            '<div class="bx"><h3>Retocar imagen</h3><div class="md"><button type="button" data-m="varita">Quitar de un toque</button><button type="button" data-m="goma">Borrar con el dedo</button><button type="button" data-m="volver">Devolver</button></div><p class="n"></p><div class="lz"><canvas></canvas></div><label class="tm">Tama\xF1o <input type="range" min="6" max="120" value="34" aria-label="Tama\xF1o del borrador"></label><div class="bt"><button type="button" class="und">\u21B6 Deshacer</button><button type="button" class="res">Empezar de nuevo</button><button type="button" class="can">Cancelar</button><button type="button" class="ok">Listo</button></div></div>'),
          document.body.appendChild(M));
        var cv = $("canvas", M),
          cx = cv.getContext("2d"),
          tam = $("input", M),
          obj = null,
          hist = [],
          base2 = null,
          dib = !1,
          last = null;
        function foto() {
          return cx.getImageData(0, 0, cv.width, cv.height);
        }
        function cerrar2() {
          (M.classList.remove("on"), (obj = null), (hist = []), (base2 = null));
        }
        function pos(e) {
          var r = cv.getBoundingClientRect(),
            k = cv.width / r.width;
          return {
            x: (e.clientX - r.left) * k,
            y: (e.clientY - r.top) * k,
            k: k,
          };
        }
        var modo = "varita",
          orig = null,
          dejo = null,
          AY = {
            varita:
              "Toca la parte que quieres quitar, por ejemplo el blanco de adentro de una letra.",
            goma: "Pasa el dedo o el mouse sobre lo que quieras borrar.",
            volver:
              "Toca un hueco para recuperarlo entero, o pinta encima para devolverlo poco a poco.",
          };
        function ponModo(m) {
          ((modo = m),
            $$(".md button", M).forEach(function (b) {
              var on = b.dataset.m === m;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-pressed", on));
            }),
            ($(".n", M).textContent = AY[m]),
            $(".tm", M).toggleAttribute("hidden", m === "varita"));
        }
        $$(".md button", M).forEach(function (b) {
          b.onclick = function () {
            ponModo(b.dataset.m);
          };
        });
        function varita(p, volver) {
          var W = cv.width,
            H = cv.height,
            x0 = Math.round(p.x),
            y0 = Math.round(p.y);
          if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return !1;
          var id = foto(),
            d = id.data,
            s = y0 * W + x0,
            vs = new Uint8Array(W * H),
            q = [s],
            h = 0,
            i,
            k,
            od = volver && orig ? orig.data : null,
            borde = !1;
          if (volver ? !od || d[s * 4 + 3] > 128 : d[s * 4 + 3] < 20) return !1;
          var r0 = d[s * 4],
            g0 = d[s * 4 + 1],
            b0 = d[s * 4 + 2];
          vs[s] = 1;
          function vec(i2) {
            var x = i2 % W;
            return [
              x > 0 ? i2 - 1 : -1,
              x < W - 1 ? i2 + 1 : -1,
              i2 - W,
              i2 + W < W * H ? i2 + W : -1,
            ];
          }
          function dif(z) {
            return (
              Math.abs(d[z * 4] - r0) * 0.3 +
              Math.abs(d[z * 4 + 1] - g0) * 0.59 +
              Math.abs(d[z * 4 + 2] - b0) * 0.11
            );
          }
          for (; h < q.length;)
            ((i = q[h++]),
              (i % W === 0 || i % W === W - 1 || i < W || i >= W * H - W) &&
                (borde = !0),
              vec(i).forEach(function (z) {
                z < 0 ||
                  vs[z] ||
                  ((volver
                    ? d[z * 4 + 3] <= 128
                    : d[z * 4 + 3] >= 20 && dif(z) < 26) &&
                    ((vs[z] = 1), q.push(z)));
              }));
          if (volver && borde) return !1;
          var ext = q;
          for (k = 0; k < 2; k++) {
            var nx = [];
            (ext.forEach(function (i2) {
              vec(i2).forEach(function (z) {
                z >= 0 && !vs[z] && ((vs[z] = k ? 3 : 2), nx.push(z));
              });
            }),
              (ext = nx));
          }
          for (i = 0; i < W * H; i++)
            if (vs[i])
              if (volver) for (k = 0; k < 4; k++) d[i * 4 + k] = od[i * 4 + k];
              else
                vs[i] === 1
                  ? (d[i * 4 + 3] = 0)
                  : (d[i * 4 + 3] = d[i * 4 + 3] * Math.min(1, dif(i) / 150));
          return (cx.putImageData(id, 0, 0), !0);
        }
        function trazo(p) {
          if (modo === "volver") {
            if (!dejo) return;
            for (
              var R = Math.max(1, (+tam.value * p.k) / 2),
                a = last || p,
                n = Math.max(
                  1,
                  Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / (R * 0.5)),
                ),
                i = 1;
              i <= n;
              i++
            ) {
              var X = a.x + ((p.x - a.x) * i) / n,
                Y = a.y + ((p.y - a.y) * i) / n;
              (cx.save(),
                cx.beginPath(),
                cx.arc(X, Y, R, 0, 7),
                cx.clip(),
                cx.clearRect(X - R - 1, Y - R - 1, 2 * R + 2, 2 * R + 2),
                cx.drawImage(dejo, 0, 0),
                cx.restore());
            }
            last = p;
            return;
          }
          (cx.save(),
            (cx.globalCompositeOperation = "destination-out"),
            (cx.lineCap = "round"),
            (cx.lineJoin = "round"),
            (cx.lineWidth = +tam.value * p.k),
            cx.beginPath(),
            cx.moveTo(last ? last.x : p.x, last ? last.y : p.y),
            cx.lineTo(p.x + 0.01, p.y + 0.01),
            cx.stroke(),
            cx.restore(),
            (last = p));
        }
        bt.onclick = function () {
          var o = canvas.getActiveObject();
          if (!(!o || o.type !== "image" || !o.getSrc)) {
            var im = new Image();
            ((im.onload = function () {
              ((obj = o),
                (cv.width = im.width),
                (cv.height = im.height),
                cx.clearRect(0, 0, cv.width, cv.height),
                cx.drawImage(im, 0, 0),
                (base2 = foto()),
                (hist = []),
                (orig = dejo = null),
                ponModo("varita"));
              var bv = $(".md [data-m=volver]", M);
              if (((bv.hidden = !0), o.archivo && o.archivo.url)) {
                var im2 = new Image();
                ((im2.onload = function () {
                  if (!(
                    obj !== o ||
                    Math.abs(im2.width - cv.width) > 1 ||
                    Math.abs(im2.height - cv.height) > 1
                  )) {
                    var c2 = document.createElement("canvas");
                    ((c2.width = cv.width), (c2.height = cv.height));
                    var x2 = c2.getContext("2d");
                    (x2.drawImage(im2, 0, 0),
                      (dejo = c2),
                      (orig = x2.getImageData(0, 0, c2.width, c2.height)),
                      (bv.hidden = !1));
                  }
                }),
                  (im2.src = o.archivo.url));
              }
              (M.classList.add("on"), $(".ok", M).focus());
            }),
              (im.src = o.getSrc()));
          }
        };
        var lz = $(".lz", M);
        ((lz.style.touchAction = "none"),
          lz.addEventListener("pointerdown", function (e) {
            e.preventDefault();
            try {
              lz.setPointerCapture(e.pointerId);
            } catch (x) {}
            (hist.length >= 8 && hist.shift(), hist.push(foto()));
            var p0 = pos(e);
            if (modo === "varita") {
              varita(p0) || hist.pop();
              return;
            }
            (modo === "volver" && varita(p0, !0)) ||
              ((dib = !0), (last = null), trazo(p0));
          }),
          lz.addEventListener("pointermove", function (e) {
            dib && (e.preventDefault(), trazo(pos(e)));
          }),
          ["pointerup", "pointercancel"].forEach(function (t) {
            lz.addEventListener(t, function () {
              ((dib = !1), (last = null));
            });
          }),
          ($(".und", M).onclick = function () {
            hist.length && cx.putImageData(hist.pop(), 0, 0);
          }),
          ($(".res", M).onclick = function () {
            base2 &&
              (hist.length >= 8 && hist.shift(),
              hist.push(foto()),
              cx.putImageData(base2, 0, 0));
          }),
          ($(".can", M).onclick = cerrar2),
          M.addEventListener("click", function (e) {
            e.target === M && cerrar2();
          }),
          document.addEventListener("keydown", function (e) {
            e.key === "Escape" && M.classList.contains("on") && cerrar2();
          }),
          ($(".ok", M).onclick = function () {
            var o = obj;
            if (!o) {
              cerrar2();
              return;
            }
            var url = cv.toDataURL("image/png"),
              s1 = o.scaleX,
              s2 = o.scaleY;
            (cerrar2(),
              o.setSrc(url, function () {
                (o.set({ scaleX: s1, scaleY: s2 }),
                  (o.borrado = !0),
                  o.setCoords(),
                  canvas.requestRenderAll(),
                  saveView(),
                  panel(),
                  resumen(),
                  avisoFondo(
                    "Listo, quitamos lo que borraste. Si cambias entre \xABSin fondo\xBB y \xABCon fondo\xBB, el retoque se pierde y hay que borrarlo otra vez.",
                  ));
              }));
          }));
      })(),
      ($(".est-a-estampado", root).onclick = function () {
        var o = canvas.getActiveObject();
        o && ((o.tecnica = "estampado"), panel(), resumen());
      }),
      ($(".est-font", root).innerHTML = FONTS.map(function (f) {
        return "<option>" + f + "</option>";
      }).join("")),
      $$(".est-tec button", root).forEach(function (b) {
        b.onclick = function () {
          var o = canvas.getActiveObject();
          o && ((o.tecnica = b.dataset.t), panel(), resumen());
        };
      }),
      ($(".est-font", root).onchange = function (e) {
        var o = canvas.getActiveObject();
        (o && o.set("fontFamily", e.target.value),
          canvas.requestRenderAll(),
          setTimeout(function () {
            canvas.requestRenderAll();
          }, 400),
          panel(),
          resumen());
      }),
      ($(".est-tcolor", root).oninput = function (e) {
        var o = canvas.getActiveObject();
        (o && o.set("fill", e.target.value), canvas.requestRenderAll());
      }),
      ($(".est-borrar", root).onclick = function () {
        var o = canvas.getActiveObject();
        o && (canvas.remove(o), saveView(), panel(), resumen());
      }),
      ($(".est-dup", root).onclick = function () {
        var o = canvas.getActiveObject();
        o &&
          o.clone(function (c) {
            (c.set({ left: o.left + 24, top: o.top + 24 }),
              (c.tecnica = o.tecnica),
              (c.nombre = o.nombre),
              (c.lib = o.lib),
              (c.tinta = o.tinta),
              (c.fija = o.fija),
              (c._tk = o._tk),
              (c._tv = o._tv),
              (c._tid = o._tid),
              (c.borrado = o.borrado),
              (c.archivo = o.archivo),
              (c.sinFondo = o.sinFondo),
              (c.metodo = o.metodo),
              (c.tol = o.tol),
              (c.huecos = o.huecos),
              canvas.add(c),
              canvas.setActiveObject(c),
              saveView(),
              resumen());
          });
      }),
      ($(".est-frente", root).onclick = function () {
        var o = canvas.getActiveObject();
        (o && o.bringToFront(), saveView());
      }),
      ["selection:created", "selection:updated", "selection:cleared"].forEach(
        function (ev) {
          canvas.on(ev, panel);
        },
      ),
      canvas.on("object:modified", function () {
        (saveView(), panel(), resumen());
      }),
      canvas.on("object:scaling", function () {
        (panel(), resumen());
      }),
      canvas.on("text:changed", function () {
        (panel(), resumen());
      }));
    function tramo(o, v) {
      v = v || vistaDe(o);
      var cm = Math.round(Math.min(cmOf(o, v), tope(o, v)) * 10) / 10,
        t;
      if (o.tecnica === "bordado") {
        if (o.type === "i-text" && cm <= 10)
          t = { k: "btxt", p: 5, n: "Texto bordado", cm: cm };
        else {
          for (var i = 0; i < BOR.length && !t; i++)
            cm <= BOR[i][0] &&
              (t = { k: BOR[i][2], p: BOR[i][1], n: BOR[i][3], cm: cm });
          t || (t = { k: "b30", p: 28, n: "Bordado hasta 30 cm", cm: cm });
        }
        return ((t.no = revisarBordado(o)), t);
      }
      for (var j = 0; j < EST.length; j++)
        if (cm <= EST[j][0])
          return { k: EST[j][2], p: EST[j][1], n: EST[j][3], cm: cm, no: [] };
      return { k: "est60", p: 10, n: "Estampado hasta 60 cm", cm: cm, no: [] };
    }
    function calcular() {
      saveView();
      var l = [];
      ORDER.forEach(function (v2) {
        (S.states[v2] || []).forEach(function (o) {
          var t = tramo(o, v2);
          ((t.vista = NOMBRE[v2]),
            (t.obj = o),
            (t.v = v2),
            (t.av = limite(o, v2, cmOf(o, v2))),
            l.push(t));
        });
      });
      var best = -1,
        ahorro = -1;
      (l.forEach(function (t, i) {
        t.obj.tecnica === "estampado" &&
          t.cm <= 29 &&
          t.p > ahorro &&
          ((ahorro = t.p), (best = i));
      }),
        best < 0 &&
          l.forEach(function (t, i) {
            t.obj.tecnica === "estampado" &&
              t.p - 4 > ahorro &&
              ((ahorro = t.p - 4), (best = i));
          }),
        l.forEach(function (t, i) {
          ((t.gratis = i === best),
            t.gratis
              ? ((t.cobro = t.cm > 29 ? t.p - 4 : 0),
                (t.kCobro = t.cm > 29 ? t.k.replace("est", "reg") : null))
              : ((t.cobro = t.p), (t.kCobro = t.k)));
        }));
      var v = variante(),
        b = v ? v.price / 100 : P().desde;
      return {
        lista: l,
        base: b,
        total:
          b +
          l.reduce(function (s, t) {
            return s + t.cobro;
          }, 0),
        v: v,
      };
    }
    function linea(t) {
      return {
        n:
          (t.gratis
            ? "\uD83C\uDF81 "
            : t.no && t.no.length
              ? "\u26A0 "
              : "\uD83C\uDF66 ") +
          t.n +
          " \xB7 " +
          t.vista,
        cm:
          Math.round(t.cm) +
          " cm" +
          (t.av ? t.av[0] : "") +
          (t.no && t.no.length ? " \xB7 revisamos el bordado contigo" : ""),
        p: t.gratis ? (t.cobro ? money(t.cobro) : "") : money(t.cobro),
        g: t.gratis,
        w: t.no && t.no.length,
      };
    }
    var ultimoTotal = null;
    function resumen() {
      var c = calcular(),
        filas =
          '<li class="base"><span>' +
          NOM() +
          " " +
          esc(P().tela.toLowerCase()) +
          " \xB7 " +
          esc(colorTxt()) +
          "</span><b>" +
          money(c.base) +
          "</b></li>" +
          c.lista
            .map(function (t) {
              var L = linea(t);
              return (
                '<li class="' +
                (L.g ? "gratis" : "") +
                (L.w ? " warn" : "") +
                '"><span>' +
                esc(L.n) +
                " <small>" +
                L.cm +
                "</small></span><b>" +
                L.p +
                "</b></li>"
              );
            })
            .join("");
      if (
        ($$(".est-cot-lista").forEach(function (e) {
          e.innerHTML = filas;
        }),
        $$(".est-cot-n").forEach(function (e) {
          e.textContent = c.lista.length
            ? c.lista.length +
              " topping" +
              (c.lista.length > 1 ? "s" : "") +
              " \xB7 tu primer estampado de hasta 29 cm va gratis"
            : NOM() +
              " " +
              money(c.base) +
              " \xB7 tu primer estampado de hasta 29 cm va gratis";
        }),
        $$(".est-total").forEach(function (e) {
          e.textContent = money(c.total);
        }),
        $$(".est-count").forEach(function (e) {
          e.textContent = c.lista.length;
        }),
        ultimoTotal !== null && ultimoTotal !== c.total)
      ) {
        $$(".est-cot, .bar").forEach(function (e) {
          (e.classList.remove("sube"), e.offsetWidth, e.classList.add("sube"));
        });
        var dlt = c.total - ultimoTotal;
        $$(".est-delta").forEach(function (e) {
          ((e.textContent =
            (dlt > 0 ? "+" : "") + money(dlt).replace("$-", "-$")),
            e.classList.remove("ver"),
            e.offsetWidth,
            e.classList.add("ver"));
        });
      }
      ((ultimoTotal = c.total),
        ($(".est-sum-desc", sum).textContent =
          NOM() + " de " + P().tela.toLowerCase() + " \xB7 " + colorTxt()));
      var h3 = $("#est-sum-t");
      return (
        h3 && (h3.textContent = "Tu " + NOM().toLowerCase()),
        ($(".est-sum-dl", sum).innerHTML =
          "<dt>" +
          NOM() +
          (S.tallaOk ? " \xB7 talla " + esc(S.talla) : " \xB7 elige tu talla") +
          "</dt><dd>" +
          money(c.base) +
          "</dd>" +
          c.lista
            .map(function (t) {
              var L = linea(t);
              return (
                "<dt>" +
                esc(L.n) +
                " (" +
                L.cm +
                ')</dt><dd class="' +
                (L.g ? "g" : "") +
                '">' +
                L.p +
                "</dd>"
              );
            })
            .join("")),
        c
      );
    }
    $$(".bar .abrir").forEach(function (b) {
      b.onclick = function () {
        $(".bar", root).classList.toggle("abierta");
      };
    });
    function abrir() {
      (resumen(),
        canvas.discardActiveObject(),
        canvas.requestRenderAll(),
        panel(),
        sum.classList.add("on"),
        (document.documentElement.style.overflow = "hidden"),
        window.__estAlAbrir && window.__estAlAbrir());
    }
    function cerrar() {
      (sum.classList.remove("on"),
        (document.documentElement.style.overflow = ""));
    }
    ($$(".est-pedir", root).forEach(function (b) {
      b.onclick = abrir;
    }),
      ($(".x", sum).onclick = cerrar),
      ($(".back", sum).onclick = cerrar),
      sum.addEventListener("click", function (e) {
        e.target === sum && cerrar();
      }),
      document.addEventListener("keydown", function (e) {
        e.key === "Escape" && cerrar();
      }));
    function vistaPNG(v, px) {
      return new Promise(function (res) {
        var cv = document.createElement("canvas");
        cv.width = cv.height = px;
        var x = cv.getContext("2d");
        cargarVista(v).then(function (V) {
          ((x.fillStyle = "#f1ece1"),
            x.fillRect(0, 0, px, px),
            V && x.drawImage(pintado(V, S.color, partesR()), 0, 0, px, px));
          var objs = S.states[v] || [];
          if (!objs.length) return res(cv);
          var gp = Math.max(px, Math.min(1800, px * 4)),
            sc = new fabric.StaticCanvas(null, {
              width: gp,
              height: gp,
              enableRetinaScaling: !1,
              imageSmoothingEnabled: !0,
            });
          ((sc.getContext().imageSmoothingQuality = "high"),
            sc.setZoom(gp / SIZE));
          var n = objs.length;
          objs.forEach(function (o) {
            o.clone(function (c) {
              (sc.add(c),
                --n === 0 &&
                  (sc.renderAll(),
                  (x.imageSmoothingQuality = "high"),
                  x.drawImage(sc.getElement(), 0, 0, px, px),
                  sc.dispose(),
                  res(cv)));
            });
          });
        });
      });
    }
    function hoja() {
      return (
        saveView(),
        Promise.all(
          ORDER.map(function (v) {
            return vistaPNG(v, 900);
          }),
        ).then(function (cs) {
          var c = calcular(),
            H = document.createElement("canvas");
          ((H.width = 1800), (H.height = 2060));
          var x = H.getContext("2d");
          return (
            (x.fillStyle = "#0f2e33"),
            x.fillRect(0, 0, H.width, H.height),
            cs.forEach(function (cv, i) {
              x.drawImage(cv, (i % 2) * 900, Math.floor(i / 2) * 900);
            }),
            ORDER.forEach(function (v, i) {
              ((x.fillStyle = "rgba(15,46,51,.8)"),
                x.fillRect(
                  (i % 2) * 900 + 20,
                  Math.floor(i / 2) * 900 + 20,
                  320,
                  48,
                ),
                (x.fillStyle = "#d7ff3a"),
                (x.font = '26px "Special Elite", monospace'),
                x.fillText(
                  NOMBRE[v].toUpperCase(),
                  (i % 2) * 900 + 34,
                  Math.floor(i / 2) * 900 + 53,
                ));
            }),
            (x.fillStyle = "#f6f0e4"),
            (x.font = "64px Anton, Impact, sans-serif"),
            x.fillText(
              NOM().toUpperCase() +
                " \xB7 PERSONALIZAD" +
                (P().s === "camiseta" ? "A" : "O"),
              50,
              1895,
              1700,
            ),
            (x.font = "28px Manrope, sans-serif"),
            x.fillText(
              P().tela +
                (S.tallaOk
                  ? " \xB7 Talla " + S.talla
                  : " \xB7 Talla por elegir") +
                (partesR() ? "" : " \xB7 " + S.color.name) +
                " \xB7 " +
                c.lista.length +
                " dise\xF1o(s)",
              50,
              1945,
            ),
            partesR() && x.fillText(colorTxt(), 50, 1983),
            (x.fillStyle = "#d7ff3a"),
            (x.font = '26px "Special Elite", monospace'),
            x.fillText("", 50, 2025),
            new Promise(function (r) {
              H.toBlob(r, "image/png");
            })
          );
        })
      );
    }
    $$(".est-bajar").forEach(function (btn) {
      btn.onclick = function () {
        var b = this;
        ((b.disabled = !0),
          hoja().then(function (blob) {
            var a = document.createElement("a");
            ((a.href = URL.createObjectURL(blob)),
              (a.download = "mi-" + S.prenda + ".png"),
              document.body.appendChild(a),
              a.click(),
              a.remove(),
              (b.disabled = !1));
          }));
      };
    });
    function n1(x) {
      return String(Math.round(x * 10) / 10).replace(".", ",");
    }
    function medida(o) {
      var k = pxPorCm(vistaDe(o));
      return (
        n1(o.getScaledWidth() / k) +
        " \xD7 " +
        n1(o.getScaledHeight() / k) +
        " cm (ancho \xD7 alto)"
      );
    }
    function tecTxt(o) {
      return o.tecnica === "bordado" ? "Bordado" : "Estampado DTF";
    }
    function nomArte(t, i) {
      return "arte-" + (i + 1) + "-" + t.v + ".jpg";
    }
    function notaD(t) {
      var o = t.obj,
        n = [];
      return (
        t.av &&
          n.push(
            t.av[0] === " \xB7 se ajusta al m\xE1ximo"
              ? "ajustar a " + n1(t.cm) + " cm (la medida es referencia)"
              : t.av[0] === " \xB7 junto al cierre"
                ? "acomodar a un lado del cierre"
                : "ajustar al ancho de la pierna",
          ),
        t.no && t.no.length && n.push("confirmar el bordado con el cliente"),
        o.type === "image" &&
          o.archivo &&
          !o.lib &&
          (cmOf(o) > Math.max(o.width, o.height) / 40 + 0.5 &&
            n.push("agrandar y mejorar la imagen"),
          o.sinFondo && n.push("revisar que no quede fondo")),
        n.length ? ["DISE\xD1ADOR: " + n.join(", ")] : []
      );
    }
    function detalle(t) {
      var o = t.obj,
        g = ((Math.round(o.angle || 0) % 360) + 360) % 360;
      return [t.vista, medida(o), tecTxt(o)]
        .concat(
          o.type === "i-text"
            ? [
                "texto \xAB" +
                  txtDe(o) +
                  "\xBB" +
                  (o.apil ? " en vertical, una letra debajo de otra" : "") +
                  ", letra " +
                  o.fontFamily +
                  ", color " +
                  o.fill,
              ]
            : [],
          o.lib
            ? [
                "dise\xF1o IND " +
                  o.nombre +
                  (esTin(o)
                    ? ", arte " +
                      o._tid +
                      ", tinta " +
                      (window.__estTinta ? window.__estTinta(o._tv) : o._tv)
                    : ""),
              ]
            : [],
          g ? ["girado " + g + "\xB0"] : [],
          o.sinFondo ? ["sin fondo"] : [],
          o.borrado ? ["retocado por el cliente"] : [],
          [],
          notaD(t),
        )
        .join(" \xB7 ");
    }
    function arte(t) {
      return new Promise(function (res) {
        try {
          var o = t.obj,
            r = caja2(o),
            k = Math.min(660 / r.width, 660 / r.height),
            im = o.toCanvasElement({ multiplier: k, enableRetinaScaling: !1 }),
            c = document.createElement("canvas");
          ((c.width = 800), (c.height = 940));
          var x = c.getContext("2d");
          ((x.fillStyle = fondoDe(t.v).hex),
            x.fillRect(0, 0, 800, 800),
            (x.imageSmoothingQuality = "high"));
          var e = Math.min(1, 690 / Math.max(im.width, im.height));
          (x.drawImage(
            im,
            400 - (im.width * e) / 2,
            400 - (im.height * e) / 2,
            im.width * e,
            im.height * e,
          ),
            (x.fillStyle = "#10282d"),
            x.fillRect(0, 800, 800, 140),
            (x.textAlign = "center"),
            (x.fillStyle = "#d7ff3a"),
            (x.font = "46px Anton, Impact, sans-serif"),
            x.fillText(
              t.vista.toUpperCase() + " \xB7 " + tecTxt(o).toUpperCase(),
              400,
              858,
              760,
            ),
            (x.fillStyle = "#fff"),
            (x.font = "800 34px Manrope, sans-serif"),
            x.fillText(medida(o), 400, 912, 760),
            c.toBlob(
              function (b) {
                res(b);
              },
              "image/jpeg",
              0.9,
            ));
        } catch (e2) {
          res(null);
        }
      });
    }
    ((window.__crm = {
      // Pasa el diseño elegido a otro lado de la prenda.
      mover: function (v) {
        var o = canvas.getActiveObject();
        if (!o || v === S.view) return Promise.resolve();
        var tec = o.tecnica;
        canvas.discardActiveObject();
        canvas.remove(o);
        saveView();
        return cargarVista(v).then(function () {
          mostrarVista(v, 1);
          o.rotate(0);
          colocar(o, tec);
          return esTin(o) ? tintar(o) : null;
        });
      },
      S: S,
      ORDER: ORDER,
      guardar: saveView,
      lista: function () {
        return calcular().lista;
      },
      detalle: detalle,
      foto: vistaPNG,
      nombre: NOM,
      color: colorTxt,
      prenda: P,
    }),
      ($(".est-comprar", sum).onclick = function () {
        var btn = this,
          c = calcular(),
          err = $(".est-error", sum);
        if (((err.textContent = ""), !c.v || !S.tallaOk)) {
          err.textContent = "Elige tu talla para continuar.";
          var tq = $(".est-tallas", sum);
          (tq.classList.add("falta"),
            tq.scrollIntoView({ block: "center", behavior: "smooth" }));
          return;
        }
        ((btn.disabled = !0),
          (btn.textContent = "Preparando tu dise\xF1o\u2026"));
        var mock = null,
          artes = [];
        hoja()
          .then(function (blob) {
            return (
              (mock = blob),
              c.lista.reduce(function (p, t, i) {
                return p.then(function () {
                  return arte(t).then(function (b) {
                    artes[i] = b;
                  });
                });
              }, Promise.resolve())
            );
          })
          .then(function () {
            var fd = new FormData();
            (fd.append("id", c.v.id),
              fd.append("quantity", 1),
              fd.append("properties[Prenda]", NOM()),
              fd.append("properties[Color]", colorTxt()),
              fd.append("properties[Tela]", P().tela),
              c.lista.forEach(function (t, i) {
                (fd.append("properties[Estampado " + (i + 1) + "]", detalle(t)),
                  artes[i] &&
                    fd.append(
                      "properties[Arte " + (i + 1) + "]",
                      artes[i],
                      nomArte(t, i),
                    ));
              }),
              c.lista.length || fd.append("properties[Dise\xF1os]", "Llano"));
            var mayor = c.lista.slice().sort(function (a, b) {
              return b.cm - a.cm;
            })[0];
            return (
              fd.append("properties[_Vista]", mayor ? mayor.v : "frente"),
              fd.append(
                "properties[Mockup]",
                mock,
                "mockup-" + S.prenda + ".png",
              ),
              S.files.slice(0, 5).forEach(function (x, i) {
                fd.append("properties[Archivo " + (i + 1) + "]", x.f, x.f.name);
              }),
              fetch("/cart/add.js", {
                method: "POST",
                body: fd,
                headers: { Accept: "application/json" },
              }).then(function (r) {
                if (!r.ok)
                  return r.json().then(function (e) {
                    throw new Error(
                      e.description || "No se pudo agregar al carrito",
                    );
                  });
              })
            );
          })
          .then(function () {
            return c.lista.reduce(function (p, t, i) {
              if (!t.kCobro || !CFG.toppings[t.kCobro]) return p;
              var pon = function (conArte) {
                var fd = new FormData();
                return (
                  fd.append("id", CFG.toppings[t.kCobro]),
                  fd.append("quantity", 1),
                  fd.append(
                    "properties[Para]",
                    NOM() + " " + S.color.name + " \xB7 talla " + S.talla,
                  ),
                  fd.append("properties[Va en]", t.vista),
                  fd.append("properties[Tama\xF1o]", medida(t.obj)),
                  fd.append("properties[T\xE9cnica]", tecTxt(t.obj)),
                  conArte &&
                    artes[i] &&
                    fd.append("properties[Arte]", artes[i], nomArte(t, i)),
                  fetch("/cart/add.js", {
                    method: "POST",
                    body: fd,
                    headers: { Accept: "application/json" },
                  }).then(function (r) {
                    if (!r.ok)
                      throw new Error(
                        "No se pudieron agregar los toppings. Escr\xEDbenos por WhatsApp.",
                      );
                  })
                );
              };
              return p.then(function () {
                return pon(!0)
                  .catch(function () {
                    return pon(!0);
                  })
                  .catch(function () {
                    return pon(!1);
                  });
              });
            }, Promise.resolve());
          })
          .then(function () {
            return S.outfit.length
              ? fetch("/cart/add.js", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                  },
                  body: JSON.stringify({
                    items: S.outfit.map(function (o) {
                      return { id: o.id, quantity: 1 };
                    }),
                  }),
                }).then(
                  function (r) {
                    return r.ok;
                  },
                  function () {
                    return !1;
                  },
                )
              : !0;
          })
          .then(function (ok) {
            if (ok) {
              location.href = "/cart";
              return;
            }
            ((err.textContent =
              "Tu prenda ya est\xE1 en el carrito, pero uno de los extras se agot\xF3 y no se agreg\xF3."),
              (btn.disabled = !1),
              (btn.textContent = "Ir al carrito"),
              (btn.onclick = function () {
                location.href = "/cart";
              }));
          })
          .catch(function (e) {
            ((err.textContent = e.message),
              (btn.disabled = !1),
              (btn.textContent = "Confirmar y pagar"));
          });
      }),
      (function () {
        var st = document.createElement("style");
        ((st.textContent =
          "#est .est-pos{margin-top:14px}#est .est-pos .lib-tabs{padding-bottom:0}#est .est-gs{margin-top:8px}#est .est-gs .btn{flex:1 1 140px}#est .est-plant .lib-tabs{padding-bottom:0}#est .est-saved{margin:0 0 14px}#est .est-saved .lib-tabs{padding:8px 0 0}"),
          document.head.appendChild(st));
        function aviso(t) {
          $$(".est-gs-msg").forEach(function (e) {
            e.textContent = t;
          });
        }
        var sel = $(".est-sel", root),
          tools = sel && $(".tools", sel);
        if (tools) {
          var pb = document.createElement("div");
          ((pb.className = "est-pos"),
            (pb.innerHTML =
              '<span class="lbl">Col\xF3calo de un toque</span><div class="lib-tabs est-pos-b"></div>'),
            tools.parentNode.insertBefore(pb, tools));
        }
        function llenar(o) {
          var A = vistasP()[S.view].area;
          o.rotate(0);
          var k = Math.min(
            ((A[2] - A[0]) * 1.08 * SIZE) / o.width,
            ((A[3] - A[1]) * SIZE) / o.height,
          );
          (o.set({
            scaleX: k,
            scaleY: k,
            left: 0.5 * SIZE,
            top: ((A[1] + A[3]) / 2) * SIZE,
          }),
            cmOf(o) > tope(o, S.view) && escala(o, tope(o, S.view)),
            o.tecnica === "bordado" &&
              cmOf(o) > 30 &&
              (o.tecnica = "estampado"));
        }
        function pintarPos() {
          var w = $(".est-pos-b", root);
          w &&
            ((w.innerHTML =
              posV(S.view)
                .map(function (p, i) {
                  return (
                    '<button type="button" data-i="' +
                    i +
                    '">' +
                    p[0] +
                    "</button>"
                  );
                })
                .join("") +
              (esJog() || (P().cierre && S.view === "frente")
                ? ""
                : '<button type="button" data-i="c">\u2194 Centrar</button>')),
            $$("button", w).forEach(function (b) {
              b.onclick = function () {
                var o = canvas.getActiveObject();
                if (o) {
                  if (b.dataset.i === "c") o.set({ left: SIZE / 2 });
                  else if (posV(S.view)[+b.dataset.i][3] === "todo") llenar(o);
                  else {
                    var p = posV(S.view)[+b.dataset.i];
                    (p[4] != null && !o.apil && o.height <= o.width * 1.15
                      ? o.rotate(p[4])
                      : p[4] == null &&
                        Math.abs(o.angle % 180) === 90 &&
                        o.rotate(0),
                      o.set({ left: p[1] * SIZE, top: p[2] * SIZE }),
                      p[3] &&
                        cmOf(o) > (esJog() ? p[3] : 12) &&
                        escala(o, p[3]));
                  }
                  (o.setCoords(),
                    canvas.requestRenderAll(),
                    saveView(),
                    panel(),
                    resumen());
                }
              };
            }));
        }
        var panel0 = panel;
        panel = function () {
          (panel0(), pintarPos());
        };
        var guia = !1;
        (canvas.on("object:moving", function (e) {
          var o = e.target;
          o &&
          !(S.view === "frente" && (esJog() || P().cierre)) &&
          !(esJog() && S.view === "espalda") &&
          Math.abs(o.left - SIZE / 2) < 7
            ? (o.set({ left: SIZE / 2 }), (guia = !0))
            : (guia = !1);
        }),
          canvas.on("after:render", function () {
            if (guia) {
              var c = canvas.contextContainer,
                z = canvas.getZoom();
              (c.save(),
                (c.strokeStyle = "#d6ff3d"),
                (c.lineWidth = 2),
                c.setLineDash([7, 6]),
                c.beginPath(),
                c.moveTo((SIZE / 2) * z, 0),
                c.lineTo((SIZE / 2) * z, SIZE * z),
                c.stroke(),
                c.restore());
            }
          }),
          canvas.on("mouse:up", function () {
            guia && ((guia = !1), canvas.requestRenderAll());
          }));
        function serObj(o, conImg) {
          var b = {
            x: +(+o.left).toFixed(1),
            y: +(+o.top).toFixed(1),
            s: +(+o.scaleX).toFixed(7),
            a: Math.round(o.angle || 0),
            t: o.tecnica === "bordado" ? "b" : "e",
          };
          return o.type === "i-text"
            ? ((b.k = "t"),
              (b.tx = txtDe(o)),
              o.apil && (b.ap = 1),
              (b.f = o.fontFamily),
              (b.c = o.fill),
              o.curva && (b.cv = o.curva),
              o.stroke && o.strokeWidth && (b.sc = o.stroke),
              b)
            : o.lib
              ? ((b.k = "l"),
                (b.id = o.lib),
                o.tinta && ((b.ti = o.tinta), o.fija && (b.tf = 1)),
                b)
              : conImg && o.getSrc
                ? ((b.k = "i"),
                  (b.src = o.getSrc()),
                  (b.n = o.nombre || "imagen.png"),
                  b)
                : null;
        }
        function serializar(conImg) {
          saveView();
          var v = {},
            falt = 0;
          return (
            ORDER.forEach(function (k) {
              var l = [];
              ((S.states[k] || []).forEach(function (o) {
                var r = serObj(o, conImg);
                r ? l.push(r) : falt++;
              }),
                l.length && (v[k] = l));
            }),
            {
              e: {
                p: S.prenda,
                c: S.color.name,
                z: S.partes,
                t: S.talla,
                v: v,
              },
              falt: falt,
            }
          );
        }
        function libCrear(id) {
          for (var ti = 0; ti < LIB.length; ti++)
            for (var j = 0; j < LIB[ti].d.length; j++)
              if (LIB[ti].d[j].id === id)
                return (function (d) {
                  return libHoja(ti).then(function (im) {
                    var c = document.createElement("canvas");
                    return (
                      (c.width = d.r[2]),
                      (c.height = d.r[3]),
                      c
                        .getContext("2d")
                        .drawImage(
                          im,
                          d.r[0],
                          d.r[1],
                          d.r[2],
                          d.r[3],
                          0,
                          0,
                          d.r[2],
                          d.r[3],
                        ),
                      new Promise(function (res) {
                        fabric.Image.fromURL(
                          c.toDataURL("image/png"),
                          function (img) {
                            ((img.lib = /^DTIN/.test(d.id)
                              ? d.id.replace(/N$/, "")
                              : d.id),
                              (img.nombre = img.lib + " \xB7 " + d.n),
                              res(img));
                          },
                        );
                      })
                    );
                  });
                })(LIB[ti].d[j]);
          return Promise.resolve(null);
        }
        function crearObj(r, kv) {
          var p;
          if (r.k === "t") {
            var t = new fabric.IText(r.ap ? apilar(r.tx) : r.tx || "TU TEXTO", {
              lineHeight: r.ap ? 0.92 : 1.16,
              fontFamily: r.f || "Anton",
              fontSize: 64,
              fill: r.c || "#ffffff",
              textAlign: "center",
            });
            ((t.nombre = "Texto"),
              r.ap && (t.apil = !0),
              r.sc && window.__estContorno && window.__estContorno(t, !0, r.sc),
              r.cv && window.__estCurvar && window.__estCurvar(t, r.cv),
              (p = Promise.resolve(t)));
          } else
            r.k === "l"
              ? (p = libCrear(r.id).catch(function () {
                  return null;
                }))
              : r.k === "i"
                ? (p = new Promise(function (res) {
                    fabric.Image.fromURL(r.src, function (img) {
                      if (!img || !img.width) return res(null);
                      fetch(r.src)
                        .then(function (x) {
                          return x.blob();
                        })
                        .then(function (b) {
                          var x = {
                            f: new File([b], r.n || "imagen.png", {
                              type: b.type || "image/png",
                            }),
                            url: r.src,
                            cut: r.src,
                            liso: !1,
                            ya: !0,
                          };
                          (S.files.push(x),
                            (img.nombre = x.f.name),
                            (img.archivo = x),
                            (img.sinFondo = !1),
                            (img.metodo = "color"),
                            (img.tol = 34),
                            res(img));
                        })
                        .catch(function () {
                          res(img);
                        });
                    });
                  }))
                : (p = Promise.resolve(null));
          return p.then(function (o) {
            if (!o) return null;
            (r.ti && (o.tinta = r.ti), r.tf && (o.fija = 1));
            var s = r.cm
              ? (r.cm * pxPorCm(kv)) / Math.max(o.width, o.height)
              : r.s || 1;
            return (
              o.set({
                left: r.fx != null ? r.fx * SIZE : r.x,
                top: r.fy != null ? r.fy * SIZE : r.y,
                originX: "center",
                originY: "center",
                scaleX: s,
                scaleY: s,
                angle: r.a || 0,
              }),
              (o.tecnica = r.t === "b" ? "bordado" : "estampado"),
              o.setCoords(),
              o
            );
          });
        }
        function aplicarEstado(e) {
          S.cargando = (S.cargando || 0) + 1;
          var fin = function () {
            S.cargando = Math.max(0, S.cargando - 1);
          };
          return aplicarEstado0(e).then(
            function (r) {
              return (fin(), saveView(), r);
            },
            function (x) {
              throw (fin(), x);
            },
          );
        }
        function aplicarEstado0(e) {
          (e.p &&
            e.p !== S.prenda &&
            window.__estSetPrenda &&
            window.__estSetPrenda(e.p, !0),
            canvas.discardActiveObject(),
            canvas.remove.apply(canvas, canvas.getObjects()),
            (S.states = {}),
            (S.files.length = 0),
            (S.partes = partesN(e.z)));
          var ps = [];
          return (
            ORDER.forEach(function (k) {
              ((S.states[k] = []),
                ((e.v && e.v[k]) || []).forEach(function (r, i) {
                  ps.push(
                    crearObj(r, k).then(function (o) {
                      o && ((o._i = i), S.states[k].push(o));
                    }),
                  );
                }));
            }),
            Promise.all(ps).then(function () {
              ORDER.forEach(function (k) {
                S.states[k].sort(function (a, b) {
                  return a._i - b._i;
                });
              });
              var col2 = coloresP().find(function (c) {
                return c.name === e.c;
              });
              (col2 &&
                ((S.color = col2),
                $$(".est-colorname,.est-colorname2", root).forEach(
                  function (x) {
                    x.textContent = col2.name;
                  },
                ),
                $$(".est-swatches button", root).forEach(function (b) {
                  b.classList.toggle("on", b.dataset.n === col2.name);
                })),
                e.t &&
                  tallas.indexOf(tallaDe(e.t)) >= 0 &&
                  ((S.talla = tallaDe(e.t)), marcar()));
              var primera =
                ORDER.filter(function (k) {
                  return S.states[k].length;
                })[0] || "frente";
              return Promise.all(
                [cargarVista(primera)].concat(
                  ORDER.map(function (v) {
                    return Promise.all(
                      S.states[v].filter(esTin).map(function (o) {
                        return tintar(o, v);
                      }),
                    );
                  }),
                ),
              ).then(function () {
                (mostrarVista(primera), bandeja());
                var h = $(".est-hint", root);
                (h && h.classList.add("off"), resumen());
              });
            })
          );
        }
        function hayDiseno() {
          return (
            saveView(),
            ORDER.some(function (k) {
              return (S.states[k] || []).length;
            })
          );
        }
        var LLAVE =
          "crm_disenador_v1" +
          (/para=joggers/.test(location.search) ? "_j" : "");
        function cod(o) {
          return btoa(unescape(encodeURIComponent(JSON.stringify(o))))
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");
        }
        function dec(s) {
          for (s = s.replace(/-/g, "+").replace(/_/g, "/"); s.length % 4;)
            s += "=";
          return JSON.parse(decodeURIComponent(escape(atob(s))));
        }
        function guardar() {
          if (!hayDiseno()) {
            aviso("Primero agrega alg\xFAn dise\xF1o a tu " + P().s + ".");
            return;
          }
          try {
            (sessionStorage.setItem(LLAVE, JSON.stringify(serializar(!0).e)),
              aviso(
                "\u2705 Guardado en este dispositivo. Cuando vuelvas a esta p\xE1gina te lo mostramos.",
              ));
          } catch (x) {
            try {
              var s = serializar(!1);
              (sessionStorage.setItem(LLAVE, JSON.stringify(s.e)),
                aviso(
                  "\u2705 Guardado, pero sin tus im\xE1genes subidas (pesan demasiado). Los dise\xF1os IND y los textos s\xED quedaron.",
                ));
            } catch (y) {
              aviso(
                "No pudimos guardar en este dispositivo. Usa \xABDescargar dise\xF1o\xBB para no perderlo.",
              );
            }
          }
        }
        function compartir(btn) {
          if (!hayDiseno()) {
            aviso("Primero agrega alg\xFAn dise\xF1o a tu " + P().s + ".");
            return;
          }
          var s = serializar(!1),
            url = location.origin + location.pathname + "#d=" + cod(s.e),
            nota = s.falt
              ? " Tus im\xE1genes subidas van en la foto, no en el enlace."
              : "";
          ((btn.disabled = !0),
            aviso("Preparando tu dise\xF1o\u2026"),
            hoja()
              .then(function (blob) {
                btn.disabled = !1;
                var f = new File([blob], "mi-" + P().s + ".png", {
                    type: "image/png",
                  }),
                  d = {
                    title: "Mi " + P().s + " IND",
                    text: "Mira lo que arm\xE9 en IND \uD83D\uDC47",
                    url: url,
                  };
                return navigator.canShare && navigator.canShare({ files: [f] })
                  ? ((d.files = [f]),
                    navigator.share(d).then(function () {
                      aviso("");
                    }))
                  : navigator.share
                    ? navigator.share(d).then(function () {
                        aviso("");
                      })
                    : navigator.clipboard.writeText(url).then(function () {
                        aviso(
                          "\u2705 Enlace copiado. P\xE9galo en WhatsApp o donde quieras." +
                            nota,
                        );
                      });
              })
              .catch(function (x) {
                if (((btn.disabled = !1), x && x.name === "AbortError")) {
                  aviso("");
                  return;
                }
                aviso("Copia este enlace para compartirlo: " + url);
              }));
        }
        var cot = $(".est-cot", root),
          cb = cot && $(".cot-b", cot);
        if (cb) {
          var g = document.createElement("div");
          ((g.className = "cot-b est-gs"),
            (g.innerHTML =
              '<button type="button" class="btn ghost est-guardar">\uD83D\uDCBE Guardar para despu\xE9s</button><button type="button" class="btn ghost est-compartir">\uD83D\uDCE4 Compartir</button>'),
            cb.parentNode.insertBefore(g, cb.nextSibling));
          var m = document.createElement("span");
          ((m.className = "cot-n est-gs-msg"),
            m.setAttribute("role", "status"),
            g.parentNode.insertBefore(m, g.nextSibling));
        }
        var bj = $(".est-bajar", sum);
        if (bj) {
          var b2 = document.createElement("button");
          ((b2.type = "button"),
            (b2.className = "back est-compartir"),
            (b2.textContent = "\uD83D\uDCE4 Compartir mi dise\xF1o"),
            bj.parentNode.insertBefore(b2, bj.nextSibling));
          var m2 = document.createElement("p");
          ((m2.className = "n est-gs-msg"),
            b2.parentNode.insertBefore(m2, b2.nextSibling));
        }
        ($$(".est-guardar").forEach(function (b) {
          b.onclick = guardar;
        }),
          $$(".est-compartir").forEach(function (b) {
            b.onclick = function () {
              compartir(b);
            };
          }),
          (window.__estAutoGuardar = function () {
            if (hayDiseno())
              try {
                sessionStorage.setItem(LLAVE, JSON.stringify(serializar(!0).e));
              } catch (x) {
                try {
                  sessionStorage.setItem(
                    LLAVE,
                    JSON.stringify(serializar(!1).e),
                  );
                } catch (y) {}
              }
          }));
        var ESP = function (id, ti, fy, cm) {
            return {
              espalda: [
                {
                  k: "l",
                  id: id,
                  ti: ti,
                  fx: 0.5,
                  fy: fy || 0.53,
                  cm: cm || 42,
                },
              ],
            };
          },
          PLANT = [
            [
              "carretera",
              "Sin prisa",
              "Beige claro",
              ESP("DTIN-01", "#1f4a36"),
              "espalda",
              {},
            ],
            [
              "angel",
              "Casi un \xE1ngel",
              "Negro",
              ESP("DTIN-04", "#f3ead7"),
              "espalda",
              { mangas: "Gris rat\xF3n" },
            ],
            [
              "luna",
              "No estoy disponible",
              "Gris rat\xF3n",
              ESP("DTIN-06", "#f3ead7"),
              "espalda",
              {},
            ],
            [
              "domingo",
              "Domingo lento",
              "Beige claro",
              ESP("DTIN-10", "#4a2413"),
              "espalda",
              { capucha: "Caf\xE9", punos: "Caf\xE9" },
            ],
            [
              "volver",
              "Vuelve a ti",
              "Caf\xE9",
              ESP("DTIN-03", "#f0dfc4"),
              "espalda",
              {},
            ],
            [
              "jinete",
              "Coraz\xF3n salvaje",
              "Beige claro",
              ESP("DTIN-07", "#7a1420"),
              "espalda",
              { mangas: "Vino", capucha: "Beige claro" },
            ],
            [
              "galgo",
              "Vuela",
              "Gris jaspeado",
              ESP("DTIN-02", "#17140f", 0.46),
              "espalda",
              {},
            ],
            [
              "florecer",
              "Florecer",
              "Verde botella",
              ESP("DTIN-05", "#f3ead7"),
              "espalda",
              { capucha: "Beige claro" },
            ],
          ];
        function precioIdea(v) {
          var l = [];
          ORDER.forEach(function (k) {
            (v[k] || []).forEach(function (r) {
              l.push(r.cm);
            });
          });
          var t = l.map(function (cm) {
              return EST.find(function (e) {
                return cm <= e[0];
              })[1];
            }),
            b = -1;
          return (
            l.forEach(function (cm, i) {
              cm <= 29 && (b < 0 || t[i] > t[b]) && (b = i);
            }),
            b >= 0 ? (t[b] = 0) : t.length && (t[0] = 2),
            PRENDAS["hoodie-regular"].desde +
              t.reduce(function (x, y) {
                return x + y;
              }, 0)
          );
        }
        function ponerIdea(p) {
          return aplicarEstado({
            p: "hoodie-regular",
            c: p[2],
            z: p[5],
            t: S.talla,
            v: p[3],
          }).then(function () {
            if (p[4])
              return cargarVista(p[4]).then(function () {
                mostrarVista(p[4]);
              });
          });
        }
        window.__estIdeas = {
          lista: PLANT,
          poner: ponerIdea,
          foto: function (v, px) {
            return vistaPNG(v, px);
          },
        };
        var col = $(".col-panel", root),
          p1 = col && $(".paso", col);
        if (p1 && LIB.length) {
          var pl = document.createElement("div");
          pl.className = "paso est-plant";
          var IM = CFG.ideas || "";
          ((pl.innerHTML =
            '<span class="n">\u2605</span><div><span class="lbl">O empieza con una idea <small>\xB7 despu\xE9s la cambias como quieras</small></span><div class="u7-ideas est-plant-b">' +
            PLANT.map(function (p, i) {
              return (
                '<button type="button" data-i="' +
                i +
                '"><i style="background-image:url(' +
                IM +
                ");background-size:400% 200%;background-position:" +
                (((i % 4) * 100) / 3).toFixed(3) +
                "% " +
                (i > 3 ? 100 : 0) +
                '%"></i><span>' +
                esc(p[1]) +
                "</span><small>" +
                money(precioIdea(p[3])) +
                '<em class="u9-pts" aria-hidden="true">' +
                [p[2]]
                  .concat(
                    Object.keys(p[5] || {}).map(function (z) {
                      return p[5][z];
                    }),
                  )
                  .filter(function (n, k, a) {
                    return a.indexOf(n) === k;
                  })
                  .map(function (n) {
                    var q = CFG.colors.find(function (w) {
                      return w.name === n;
                    });
                    return (
                      '<i style="background:' + (q ? q.hex : "#999") + '"></i>'
                    );
                  })
                  .join("") +
                "</em></small></button>"
              );
            }).join("") +
            "</div></div>"),
            col.insertBefore(pl, p1),
            $$(".est-plant-b button", pl).forEach(function (b) {
              b.onclick = function () {
                var p = PLANT[+b.dataset.i];
                (hayDiseno() &&
                  !window.confirm(
                    "Esto reemplaza lo que llevas armado. \xBFSeguir?",
                  )) ||
                  ($$(".est-plant-b button", pl).forEach(function (o) {
                    o.classList.toggle("on", o === b);
                  }),
                  ponerIdea(p),
                  window.__estEvento && window.__estEvento("est_idea_" + p[0]));
              };
            }));
        }
        window.__estAbrir = function () {
          if (location.hash.indexOf("#d=") === 0)
            try {
              var e = dec(location.hash.slice(3));
              aplicarEstado(e).then(function () {
                var a = document.getElementById("armador");
                (a && a.scrollIntoView(),
                  aviso(
                    "Este es el dise\xF1o que te compartieron. C\xE1mbialo como quieras.",
                  ));
              });
              return;
            } catch (x) {}
          var mi = /^#idea=([a-z]+)/.exec(location.hash),
            pi =
              mi &&
              PLANT.find(function (p) {
                return p[0] === mi[1];
              });
          if (pi) {
            ponerIdea(pi).then(function () {
              var a = document.getElementById("armador");
              a && a.scrollIntoView();
            });
            return;
          }
          var g0 = null;
          try {
            g0 = JSON.parse(sessionStorage.getItem(LLAVE) || "null");
          } catch (x) {}
          if (g0 && g0.v && Object.keys(g0.v).length && col) {
            var sv = document.createElement("div");
            ((sv.className = "lib est-saved"),
              (sv.innerHTML =
                '<span class="note">Tienes un dise\xF1o guardado en este dispositivo.</span><div class="lib-tabs"><button type="button" class="on est-saved-si">Seguir con \xE9l</button><button type="button" class="est-saved-no">Borrarlo</button></div>'),
              col.insertBefore(sv, col.firstChild),
              ($(".est-saved-si", sv).onclick = function () {
                aplicarEstado(g0).then(function () {
                  sv.remove();
                });
              }),
              ($(".est-saved-no", sv).onclick = function () {
                try {
                  sessionStorage.removeItem(LLAVE);
                } catch (x) {}
                sv.remove();
              }));
          }
        };
      })(),
      (function () {
        var st = document.createElement("style");
        ((st.textContent =
          "#est .est-av2{margin:8px 0 0;font:600 13px/1.4 Manrope,sans-serif;color:#ffb199}#est .est-av2:empty{display:none}#est .est-av2 b{color:#ffd23d}#est .est-capas{margin-top:12px}#est .est-capas[hidden]{display:none!important}#est .est-capas ul{list-style:none;padding:0;margin:6px 0 0}#est .est-capas li{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid rgba(246,240,228,.12)}#est .est-capas li>button:first-child{flex:1;text-align:left;background:transparent;border:0;color:var(--crema);font:600 13px Manrope,sans-serif;cursor:pointer;padding:6px 4px;border-radius:8px}#est .est-capas li.on>button:first-child{background:rgba(214,255,61,.14);color:var(--lima)}#est .est-capas li>button+button{width:36px;height:36px;border-radius:10px;border:2px solid rgba(246,240,228,.3);background:transparent;color:var(--crema);font:800 14px Manrope,sans-serif;cursor:pointer}#est .est-txt2{display:grid;grid-template-columns:1fr auto;gap:8px 12px;align-items:center;margin-top:10px;font:700 13px Manrope,sans-serif;color:var(--crema)}#est .est-txt2[hidden]{display:none!important}#est .est-txt2 input[type=range]{width:100%;accent-color:var(--lima)}#est .est-txt2 label{display:flex;align-items:center;gap:8px}#est .est-frases{margin-top:12px}#est .est-frases .lib-tabs{padding-bottom:0}#est .est-reinicio{margin-left:8px}@media (max-width:700px){#est .lib-tabs button,#est .est-capas li>button+button{min-height:42px}#est .est-swatches button{width:34px!important;height:34px!important}#est .lib-grid span{font-size:10.5px}#est .tools button{min-height:42px}}#est-sum details.est-guia{margin:10px 0 4px;font:500 13px Manrope,sans-serif}#est-sum details.est-guia summary{cursor:pointer;font-weight:800}#est-sum .est-guia table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12.5px}#est-sum .est-guia th,#est-sum .est-guia td{padding:5px 4px;text-align:center;border-bottom:1px solid rgba(127,127,127,.25)}#est-sum .est-guia tr.on td{font-weight:800}#est-sum .est-guia a{color:inherit}"),
          document.head.appendChild(st));
        var sel = $(".est-sel", root),
          av = document.createElement("p");
        ((av.className = "est-av2"), av.setAttribute("role", "status"));
        var ea = $(".est-aviso", sel);
        ea.parentNode.insertBefore(av, ea.nextSibling);
        function lum(r, g, b) {
          function f(c) {
            return (
              (c /= 255),
              c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
            );
          }
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        }
        function hexRGB(h) {
          ((h = String(h || "#000").replace("#", "")),
            h.length === 3 &&
              (h = h
                .split("")
                .map(function (c) {
                  return c + c;
                })
                .join("")));
          var n = parseInt(h, 16) || 0;
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        }
        function contraste(a, b) {
          var x = Math.max(a, b),
            y = Math.min(a, b);
          return (x + 0.05) / (y + 0.05);
        }
        var COL = {};
        function colorImg(o) {
          var src = o.getSrc && o.getSrc();
          if (!src) return null;
          if (COL[src]) return COL[src];
          var el = o.getElement(),
            c = document.createElement("canvas"),
            k = Math.min(1, 80 / Math.max(el.width || 1, el.height || 1));
          ((c.width = Math.max(1, Math.round((el.width || 1) * k))),
            (c.height = Math.max(1, Math.round((el.height || 1) * k))));
          var x = c.getContext("2d");
          try {
            x.drawImage(el, 0, 0, c.width, c.height);
            for (
              var d = x.getImageData(0, 0, c.width, c.height).data,
                r = 0,
                g = 0,
                b = 0,
                n = 0,
                i = 0;
              i < d.length;
              i += 4
            )
              d[i + 3] < 128 ||
                ((r += d[i]), (g += d[i + 1]), (b += d[i + 2]), n++);
            if (!n) return null;
            var q = [r / n, g / n, b / n],
              s2 = 0;
            for (i = 0; i < d.length; i += 4)
              d[i + 3] < 128 ||
                (s2 +=
                  Math.pow(d[i] - q[0], 2) +
                  Math.pow(d[i + 1] - q[1], 2) +
                  Math.pow(d[i + 2] - q[2], 2));
            return Math.sqrt(s2 / n) > 55 ? null : (COL[src] = q);
          } catch (e) {
            return null;
          }
        }
        function avisos(o) {
          var m = [];
          if (!o) {
            av.innerHTML = "";
            return;
          }
          var cm = cmOf(o),
            prenda = hexRGB(colorVista().hex),
            Lp = lum(prenda[0], prenda[1], prenda[2]);
          if (o.type === "image" && o.archivo && !o.lib) {
            var px = Math.max(o.width, o.height),
              nit = Math.floor(px / 40);
            cm > nit + 0.5 &&
              m.push(
                "<b>Aqu\xED puede verse borrosa, y no pasa nada.</b> La usamos de referencia: antes de producir la agrandamos y mejoramos con IA. Si tienes una versi\xF3n m\xE1s grande, mejor.",
              );
          }
          var col = o.type === "i-text" ? hexRGB(o.fill) : colorImg(o);
          if (col && !(o.type === "i-text" && o.stroke && o.strokeWidth > 0)) {
            var cr = contraste(lum(col[0], col[1], col[2]), Lp);
            cr < 1.6 &&
              m.push(
                "\u26A0 <b>Casi no se va a ver:</b> el color de tu dise\xF1o se parece mucho al de la prenda (" +
                  esc(colorVista().name) +
                  "). Prueba otro color de prenda" +
                  (o.type === "i-text"
                    ? ", otro color de letra o ponle contorno"
                    : "") +
                  "." +
                  (function (n) {
                    return coloresP().some(function (q) {
                      return q.name === n;
                    })
                      ? '<br><button type="button" class="est-fixcol" data-c="' +
                          n +
                          '">Probar en ' +
                          n.toLowerCase() +
                          "</button>"
                      : "";
                  })(lum(col[0], col[1], col[2]) > 0.18 ? "Negro" : "Blanco"),
              );
          }
          av.innerHTML = m.join("<br>");
        }
        var cap = document.createElement("div");
        ((cap.className = "est-capas"),
          (cap.hidden = !0),
          (cap.innerHTML =
            '<span class="lbl">Dise\xF1os en esta vista <small>\xB7 el de arriba se ve encima</small></span><ul></ul>'));
        var limp = $(".est-limpiar", root);
        limp.parentNode.insertBefore(cap, limp);
        function nombreObj(o) {
          return o.type === "i-text"
            ? "\uD83D\uDD24 \xAB" + String(txtDe(o) || "").slice(0, 22) + "\xBB"
            : o.lib
              ? "\uD83C\uDFA8 " + (o.nombre || o.lib)
              : "\uD83D\uDCF7 " + (o.nombre || "Imagen");
        }
        function pintarCapas() {
          var objs = canvas.getObjects(),
            act = canvas.getActiveObject(),
            ul = $("ul", cap);
          ((cap.hidden = objs.length < 1),
            (ul.innerHTML = objs
              .slice()
              .reverse()
              .map(function (o) {
                var i = objs.indexOf(o);
                return (
                  "<li" +
                  (o === act ? ' class="on"' : "") +
                  ' data-i="' +
                  i +
                  '"><button type="button">' +
                  esc(nombreObj(o)) +
                  " <small>" +
                  cmOf(o).toFixed(0) +
                  ' cm</small></button><button type="button" data-m="1" aria-label="Subir">\u25B2</button><button type="button" data-m="-1" aria-label="Bajar">\u25BC</button></li>'
                );
              })
              .join("")),
            $$("li", ul).forEach(function (li) {
              var o = objs[+li.dataset.i],
                bs = li.querySelectorAll("button");
              ((bs[0].onclick = function () {
                (canvas.setActiveObject(o), canvas.requestRenderAll(), panel());
              }),
                (bs[1].onclick = function () {
                  (canvas.bringForward(o),
                    saveView(),
                    canvas.requestRenderAll(),
                    pintarCapas());
                }),
                (bs[2].onclick = function () {
                  (canvas.sendBackwards(o),
                    saveView(),
                    canvas.requestRenderAll(),
                    pintarCapas());
                }));
            }));
        }
        (canvas.on("object:added", pintarCapas),
          canvas.on("object:removed", pintarCapas));
        var rb = document.createElement("button");
        ((rb.type = "button"),
          (rb.className = "lnk est-reinicio"),
          (rb.textContent = "\u21BA Empezar de nuevo"),
          limp.parentNode.insertBefore(rb, limp.nextSibling),
          (rb.onclick = function () {
            window.confirm("\xBFBorrar todo lo que armaste en las 4 vistas?") &&
              (canvas.discardActiveObject(),
              canvas.remove.apply(canvas, canvas.getObjects()),
              (S.states = {}),
              (S.files.length = 0),
              (S.partes = {}),
              pintarBase(S.view),
              saveView(),
              bandeja(),
              panel(),
              resumen());
          }));
        var MEDH = {
            XS: [60, 48, 55],
            S: [63, 50, 57],
            M: [66, 52, 60],
            L: [70, 54, 63],
            XL: [74, 59, 65],
            "2XL": [78, 63, 68],
          },
          MEDP = {
            hoodie: MEDH,
            cierre: MEDH,
            buzo: MEDH,
            camiseta: {
              XS: [67, 58],
              S: [69.5, 58],
              M: [72, 60],
              L: [74.5, 60],
              XL: [77, 62],
            },
            "camiseta-normal": {
              XS: [62, 46],
              S: [65, 48],
              M: [68, 50],
              L: [71, 52],
              XL: [74, 54],
              "2XL": [74, 57],
            },
          },
          tl = $(".est-tallas", sum);
        if (tl) {
          var marcaGuia = function () {
              $$("tr[data-t]", gd).forEach(function (r) {
                r.classList.toggle(
                  "on",
                  !!S.tallaOk && r.dataset.t === S.talla,
                );
              });
            },
            pintaGuia = function () {
              var MED = MEDP[S.prenda],
                m3 = !/camiseta/.test(S.prenda),
                abierto = gd.open;
              if (!MED) {
                ((gd.innerHTML =
                  '<summary>\uD83D\uDCCF \xBFCu\xE1l es mi talla?</summary><p class="n">' +
                  (P().fam === "ninos"
                    ? "La talla va por edad. Si tu peque est\xE1 entre dos tallas, elige la m\xE1s grande."
                    : "Elige la talla que usas siempre.") +
                  " Antes de producir confirmamos contigo las medidas por WhatsApp.</p>"),
                  (gd.open = abierto));
                return;
              }
              ((gd.innerHTML =
                "<summary>\uD83D\uDCCF \xBFCu\xE1l es mi talla?</summary><table><thead><tr><th>Talla</th><th>Largo</th><th>Ancho</th>" +
                (m3 ? "<th>Manga</th>" : "") +
                "</tr></thead><tbody>" +
                tallas
                  .filter(function (t) {
                    return MED[t];
                  })
                  .map(function (t) {
                    return (
                      '<tr data-t="' +
                      esc(t) +
                      '"><td>' +
                      esc(t) +
                      "</td><td>" +
                      String(MED[t][0]).replace(".", ",") +
                      "</td><td>" +
                      MED[t][1] +
                      "</td>" +
                      (m3 ? "<td>" + MED[t][2] + "</td>" : "") +
                      "</tr>"
                    );
                  })
                  .join("") +
                '</tbody></table><p class="n">Medidas de la prenda en cm, tomadas en plano (ancho = de axila a axila). Corte ' +
                (S.prenda === "camiseta-normal" ? "regular" : "oversize") +
                " unisex. Tip: mide " +
                (/camiseta/.test(S.prenda)
                  ? "una camiseta tuya que te guste"
                  : "una prenda tuya que te guste") +
                ' y comp\xE1rala. <a href="/pages/guia-de-tallas" target="_blank" rel="noopener">Ver la gu\xEDa completa</a></p>'),
                (gd.open = abierto),
                marcaGuia());
            },
            gd = document.createElement("details");
          ((gd.className = "est-guia"),
            tl.parentNode.insertBefore(gd, tl.nextSibling),
            (window.__estMarcaGuia = marcaGuia),
            (window.__estGuia = pintaGuia),
            pintaGuia());
        }
        var txo = $(".est-txtops", sel),
          t2 = document.createElement("div");
        ((t2.className = "est-txt2"),
          (t2.hidden = !0),
          (t2.innerHTML =
            '<span>Curva</span><span class="est-cv-v">0</span><input type="range" class="est-curva" min="-100" max="100" step="5" value="0" aria-label="Curva del texto" style="grid-column:1/-1"><label><input type="checkbox" class="est-ct"> Contorno</label><input type="color" class="est-ctc" value="#000000" aria-label="Color del contorno">'),
          txo.parentNode.insertBefore(t2, txo.nextSibling));
        function curvar(o, c) {
          if (
            ((o.curva = c),
            o.path && o.set({ path: null }),
            o.initDimensions(),
            !c)
          ) {
            o.setCoords();
            return;
          }
          var w = o.width,
            span = Math.max(0.15, (Math.abs(c) / 100) * Math.PI * 1.4),
            R = w / span,
            h = span / 2,
            sx2 = -R * Math.sin(h),
            d;
          if (c > 0) {
            var y = R * (1 - Math.cos(h));
            d =
              "M " +
              sx2 +
              " " +
              y +
              " A " +
              R +
              " " +
              R +
              " 0 0 1 " +
              -sx2 +
              " " +
              y;
          } else {
            var y2 = -R * (1 - Math.cos(h));
            d =
              "M " +
              sx2 +
              " " +
              y2 +
              " A " +
              R +
              " " +
              R +
              " 0 0 0 " +
              -sx2 +
              " " +
              y2;
          }
          (o.set({
            path: new fabric.Path(d, { visible: !1, fill: "", stroke: "" }),
            pathAlign: "center",
            pathStartOffset: 0,
          }),
            o.initDimensions(),
            o.setCoords());
        }
        function contorno(o, on, c) {
          o.set(
            on
              ? {
                  stroke: c,
                  strokeWidth: Math.max(2, Math.round(o.fontSize / 14)),
                  paintFirst: "stroke",
                  strokeLineJoin: "round",
                }
              : { stroke: null, strokeWidth: 0 },
          );
        }
        ((window.__estCurvar = curvar),
          (window.__estContorno = contorno),
          $(".est-curva", t2).addEventListener("input", function (e) {
            var o = canvas.getActiveObject();
            !o ||
              o.type !== "i-text" ||
              (($(".est-cv-v", t2).textContent = e.target.value),
              curvar(o, +e.target.value),
              canvas.requestRenderAll(),
              saveView(),
              panel(),
              resumen());
          }));
        function aplicaCt() {
          var o = canvas.getActiveObject();
          !o ||
            o.type !== "i-text" ||
            (contorno(o, $(".est-ct", t2).checked, $(".est-ctc", t2).value),
            canvas.requestRenderAll(),
            saveView(),
            panel());
        }
        ($(".est-ct", t2).addEventListener("change", aplicaCt),
          $(".est-ctc", t2).addEventListener("input", aplicaCt),
          canvas.on("text:changed", function (e) {
            var o = e.target;
            o && o.curva && (curvar(o, o.curva), canvas.requestRenderAll());
          }),
          $(".est-font", root).addEventListener("change", function () {
            var o = canvas.getActiveObject();
            o &&
              o.curva &&
              setTimeout(function () {
                (curvar(o, o.curva), canvas.requestRenderAll());
              }, 450);
          }));
        var FR = [
            ["MAM\xC1 DE TU NOMBRE", "Pacifico", "#ffffff"],
            ["PAP\xC1 DE TU NOMBRE", "Anton", "#ffffff"],
            ["TEAM TU APELLIDO", "Bebas Neue", "#ffffff"],
            ["EST. 2026", "Special Elite", "#ffffff"],
            ["593 \xB7 DESDE ECUADOR", "Anton", "#ffd23d"],
            ["CLASE 2027", "Archivo Black", "#ffffff"],
            ["LA MEJOR T\xCDA", "Caveat", "#ffffff"],
            ["JUNTOS DESDE 2020", "Pacifico", "#ffffff"],
            ["DIOS ES BUENO", "Bebas Neue", "#ffffff"],
            ["TE AMO M\xC1S", "Caveat", "#ffffff"],
          ],
          add = $(".add", root),
          fr = document.createElement("div");
        ((fr.className = "est-frases"),
          (fr.innerHTML =
            '<span class="lbl">\uD83D\uDCAC Frases listas <small>\xB7 toca una y escribe encima</small></span><div class="lib-tabs">' +
            FR.map(function (f, i) {
              return (
                '<button type="button" data-i="' +
                i +
                '">' +
                esc(f[0]) +
                "</button>"
              );
            }).join("") +
            "</div>"),
          add.parentNode.insertBefore(fr, add.nextSibling),
          $$("button", fr).forEach(function (b) {
            b.onclick = function () {
              var f = FR[+b.dataset.i],
                col = f[2],
                Lp = lum.apply(null, hexRGB(colorVista().hex));
              col === "#ffffff" && Lp > 0.6 && (col = "#111111");
              var t = new fabric.IText(f[0], {
                fontFamily: f[1],
                fontSize: 64,
                fill: col,
                textAlign: "center",
              });
              ((t.nombre = "Texto"),
                colocar(t, "estampado"),
                escala(t, Math.min(14, defCm())),
                t.setCoords(),
                canvas.requestRenderAll(),
                saveView(),
                panel(),
                resumen(),
                setTimeout(function () {
                  document.fonts &&
                    document.fonts
                      .load('64px "' + f[1] + '"')
                      .then(function () {
                        (t.initDimensions(),
                          t.setCoords(),
                          canvas.requestRenderAll());
                      });
                }, 50));
            };
          }));
        var panel1 = panel;
        ((panel = function () {
          panel1();
          var o = canvas.getActiveObject();
          (avisos(o), pintarCapas());
          var esT = !!(o && o.type === "i-text");
          ((t2.hidden = !esT),
            esT &&
              (($(".est-curva", t2).value = o.curva || 0),
              ($(".est-cv-v", t2).textContent = o.curva || 0),
              ($(".est-ct", t2).checked = !!(o.stroke && o.strokeWidth)),
              o.stroke && ($(".est-ctc", t2).value = o.stroke)));
        }),
          canvas.on("selection:cleared", function () {
            (avisos(null), pintarCapas());
          }));
        var setColor0 = setColor;
        setColor = function (c) {
          (setColor0(c), avisos(canvas.getActiveObject()));
        };
      })(),
      (function () {
        var orden = [];
        function pintarSwatches() {
          var cs = coloresP();
          (($(".est-swatches", root).innerHTML = cs
            .map(function (c) {
              return (
                '<button type="button" title="' +
                esc(c.name) +
                '" aria-label="' +
                esc(c.name) +
                '" data-n="' +
                esc(c.name) +
                '" style="background:' +
                c.hex +
                '"' +
                (c.jasp ? ' class="jasp"' : "") +
                (c.name === S.color.name ? ' class="on"' : "") +
                "></button>"
              );
            })
            .join("")),
            $$(".est-swatches button", root).forEach(function (b) {
              b.onclick = function () {
                setColor(
                  cs.find(function (c) {
                    return c.name === b.dataset.n;
                  }),
                );
              };
            }));
          var sm = $(".est-colorname2", root);
          ((sm = sm && sm.parentNode.querySelector("small")),
            sm && (sm.textContent = "\xB7 " + cs.length + " colores"));
        }
        function textos() {
          var w = $(".who", root),
            p = P();
          w &&
            (w.innerHTML =
              esc(p.n) +
              " de <b>" +
              esc(p.tela.toLowerCase()) +
              "</b>. Tallas " +
              esc(tallas[0]) +
              " a " +
              esc(tallas[tallas.length - 1]) +
              ".");
          var t = $("#est-sum-t");
          (t && (t.textContent = "Tu " + p.n.toLowerCase()),
            $$(".est-pedir", root).forEach(function (b) {
              b.textContent = "Pedir mi " + p.s;
            }));
          var ab = esJog()
            ? {
                espalda: "Atr\xE1s",
                derecha: "Pierna der.",
                izquierda: "Pierna izq.",
              }
            : {
                espalda: "Espalda",
                derecha: "Manga der.",
                izquierda: "Manga izq.",
              };
          $$(".est-views button", root).forEach(function (b) {
            var n = [].slice.call(b.childNodes).filter(function (x) {
              return x.nodeType === 3 && x.nodeValue.trim();
            })[0];
            n && ab[b.dataset.v] && (n.nodeValue = ab[b.dataset.v]);
          });
        }
        function setPrenda(k, silencio) {
          if (!(!PRENDAS[k] || k === S.prenda)) {
            saveView();
            var de = P();
            (silencio || canvas.discardActiveObject(),
              (S.prenda = k),
              ponerTallas(),
              silencio || acomodar(de),
              Object.keys(VD).forEach(function (q) {
                q.split("|")[0] !== k && delete VD[q];
              }));
            var cs = coloresP(),
              zz = zonasP();
            if (
              (Object.keys(S.partes).forEach(function (z) {
                (zz.indexOf(z) < 0 ||
                  !cs.some(function (q) {
                    return q.name === S.partes[z];
                  })) &&
                  delete S.partes[z];
              }),
              (S.color =
                cs.find(function (c) {
                  return c.name === S.color.name;
                }) ||
                cs.find(function (c) {
                  return c.name === "Gris jaspeado";
                }) ||
                cs[0]),
              pintarSwatches(),
              setColor(S.color),
              textos(),
              window.__estGuia && window.__estGuia(),
              $$(".est-prenda-b button", root).forEach(function (b) {
                var on = b.dataset.p === k;
                (b.classList.toggle("on", on),
                  b.setAttribute("aria-pressed", on));
              }),
              loadView(S.view),
              setTimeout(function () {
                (panel(), resumen());
              }, 60),
              !silencio)
            ) {
              var m = $(".est-prenda-m", root);
              m &&
                (m.textContent =
                  P().n +
                  " $" +
                  (P().desde || 20) +
                  " \xB7 " +
                  (P().bolsillo
                    ? "al frente hasta " + P().frenteMax + " cm por el bolsillo"
                    : "al frente hasta " + P().frenteMax + " cm"));
            }
          }
        }
        if (((window.__estSetPrenda = setPrenda), orden.length > 1)) {
          var col = $(".col-panel", root),
            d = document.createElement("div");
          ((d.className = "paso est-prenda"),
            (d.innerHTML =
              '<span class="n">0</span><div><span class="lbl">Elige tu prenda</span><div class="lib-tabs est-prenda-b">' +
              orden
                .map(function (k) {
                  var p = PRENDAS[k];
                  return (
                    '<button type="button" data-p="' +
                    k +
                    '" aria-pressed="' +
                    (k === S.prenda) +
                    '"' +
                    (k === S.prenda ? ' class="on"' : "") +
                    ">" +
                    EMO[k] +
                    " " +
                    esc(p.n) +
                    " \xB7 $" +
                    (p.desde || 20) +
                    "</button>"
                  );
                })
                .join("") +
              '</div><span class="note est-prenda-m" role="status"></span></div>'),
            col.insertBefore(d, col.firstChild),
            $$(".est-prenda-b button", d).forEach(function (b) {
              b.onclick = function () {
                setPrenda(b.dataset.p);
              };
            }));
        }
        textos();
      })(),
      (function () {
        var col = $(".col-panel", root),
          colS = $(".col-stage", root);
        if (!col || !colS) return;
        root.classList.add("ux6");
        var st = document.createElement("style");
        ((st.textContent =
          '#est.ux6{overflow:clip}#est.ux6 .col-stage{top:calc(var(--ux-top,0px) + 12px)}#est.ux6 .stage .est-hint{display:none!important}#est .ux-pasos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 14px;position:relative}#est .ux-pasos button{display:flex;flex-direction:column;align-items:center;gap:4px;background:transparent;border:0;color:var(--mute);font:700 12.5px Manrope,sans-serif;cursor:pointer;padding:4px 2px;min-height:44px}#est .ux-pasos i{font-style:normal;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid rgba(246,240,228,.35);font:400 16px Anton,Impact,sans-serif;color:var(--crema);background:var(--fondo)}#est .ux-pasos button.hecho i{background:var(--fondo3);border-color:var(--lima);color:var(--lima)}#est .ux-pasos button.on{color:var(--crema)}#est .ux-pasos button.on i{background:var(--lima);border-color:var(--lima);color:var(--fondo)}#est .ux-pasos:before{content:"";position:absolute;left:12.5%;right:12.5%;top:19px;height:2px;background:rgba(246,240,228,.18);z-index:0}#est .ux-pasos button{position:relative;z-index:1}#est .ux6 .col-panel .paso>.n,#est.ux6 .col-panel .paso>.n{display:none}#est.ux6 [data-s][hidden]{display:none!important}#est .ux-nav{display:flex;gap:10px;margin:4px 0 14px}#est .ux-nav button{flex:1;min-height:48px;border-radius:999px;font:800 15px Manrope,sans-serif;cursor:pointer}#est .ux-nav .ux-ant{flex:0 0 auto;padding:0 18px;background:transparent;color:var(--crema);border:2px solid rgba(246,240,228,.45)}#est .ux-nav .ux-sig{background:var(--lima);color:var(--fondo);border:0;box-shadow:3px 3px 0 var(--coral)}#est .ux-nav button[hidden]{display:none}#est .est-views button small{display:block;font:800 10.5px Manrope,sans-serif;opacity:.75;letter-spacing:.02em}#est .est-views button.lleno small{opacity:1;color:var(--lima)}#est .est-views button.on.lleno small{color:var(--fondo)}#est .ux-zona{position:absolute;border:2px dashed rgba(47,91,255,.75);border-radius:10px;pointer-events:none;opacity:0;transition:opacity .2s}#est .stage.ux-ver .ux-zona{opacity:1}#est .ux-zona span{position:absolute;left:50%;top:-12px;transform:translateX(-50%);white-space:nowrap;background:var(--azul);color:#fff;font:800 10.5px Manrope,sans-serif;padding:3px 8px;border-radius:999px}#est .ux-cal{position:absolute;left:10px;bottom:46px;z-index:3;font:800 12px Manrope,sans-serif;padding:6px 10px;border-radius:999px;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.25)}#est .ux-cal[hidden]{display:none}#est .ux-cal.v{background:#2fbf71;color:#fff}#est .ux-cal.a{background:#ffd23d;color:#111}#est .ux-cal.r{background:var(--coral);color:#fff}#est .ux-zonas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 12px}#est .ux-zonas button{text-align:left;background:var(--fondo);border:2px dashed rgba(246,240,228,.3);border-radius:14px;padding:10px 12px;color:var(--crema);cursor:pointer;min-height:56px}#est .ux-zonas button.lleno{border-style:solid;border-color:var(--lima)}#est .ux-zonas b{display:block;font:800 13px Manrope,sans-serif}#est .ux-zonas span{font:600 12px Manrope,sans-serif;color:var(--mute)}#est .ux-zonas button.lleno span{color:var(--lima)}#est .ux-rev .cot-l{margin:0 0 8px}#est .ux-tot{display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid rgba(246,240,228,.2);padding-top:8px;margin:4px 0 12px;font:800 15px Manrope,sans-serif}#est .ux-tot b{font:400 40px Anton,Impact,sans-serif;color:var(--lima)}#est .ux-conf{list-style:none;margin:0 0 14px;padding:12px 14px;background:rgba(214,255,61,.08);border:1px solid rgba(214,255,61,.35);border-radius:14px;font:600 13px/1.5 Manrope,sans-serif}#est .ux-conf li+li{margin-top:4px}#est .ux-rev .ux-pedir{width:100%}#est .ux-gs2{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#est .ux-gs2 .btn{flex:1 1 130px;padding:12px 14px;font-size:14px}#est .ux-coach{position:absolute;inset:0;z-index:8;background:rgba(15,46,51,.9);display:flex;flex-direction:column;justify-content:center;gap:10px;padding:20px;color:var(--crema);font:600 14px/1.45 Manrope,sans-serif}#est .ux-coach h3{font:400 30px Anton,Impact,sans-serif;text-transform:uppercase;margin:0;color:var(--lima)}#est .ux-coach ol{margin:0;padding-left:20px}#est .ux-coach li{margin:6px 0}#est .ux-coach .btn{align-self:flex-start;padding:12px 24px}@media(max-width:860px){#est.ux6 .col-stage{position:sticky;top:var(--ux-top,0px);z-index:6;background:var(--fondo);padding:6px 0 8px;margin:0 -14px;padding-left:14px;padding-right:14px;box-shadow:0 10px 14px -12px rgba(0,0,0,.6)}#est.ux6 .col-stage .stage{width:min(100%,40vh);margin:0 auto}#est.ux6 .est-views{justify-content:center;margin-top:8px}#est.ux6 .est-views button{padding:5px 10px;font-size:12.5px;line-height:1.2}#est.ux6 .girar{width:36px;height:36px}#est .ux-pasos button span{font-size:11.5px}}@media(prefers-reduced-motion:reduce){#est .ux-zona{transition:none}}'),
          document.head.appendChild(st));
        var NOMP = ["Prenda", "Color", "Dise\xF1o", "Revisar"],
          paso = 0,
          nav = document.createElement("div");
        ((nav.className = "ux-pasos"),
          nav.setAttribute("aria-label", "Pasos"),
          (nav.innerHTML = NOMP.map(function (n, i) {
            return (
              '<button type="button" data-p="' +
              i +
              '"><i>' +
              (i + 1) +
              "</i><span>" +
              n +
              "</span></button>"
            );
          }).join("")),
          col.insertBefore(nav, col.firstChild));
        function marcarBloques() {
          var pr = $(".est-prenda", col),
            pl = $(".est-plant", col),
            sw = $(".est-swatches", col),
            ad = $(".add", col);
          if ((pr && (pr.dataset.s = "0"), pl && (pl.dataset.s = "0"), sw)) {
            var p1 = sw.closest(".paso");
            p1 && (p1.dataset.s = "1");
          }
          if (ad) {
            var p2 = ad.closest(".paso");
            p2 && (p2.dataset.s = "2");
          }
        }
        var rev = document.createElement("div");
        ((rev.className = "paso ux-rev"),
          (rev.dataset.s = "3"),
          (rev.innerHTML =
            '<div><span class="lbl">Revisa tu <span class="ux-pn">hoodie</span> <small>\xB7 toca una zona para cambiarla</small></span><div class="ux-zonas"></div><ul class="cot-l est-cot-lista"></ul><div class="ux-tot"><span>Total</span><b class="est-total">$20</b></div><ul class="ux-conf"><li>\uD83C\uDFA8 Tu imagen es la referencia. Nuestro dise\xF1ador la agranda, la mejora y quita los restos de fondo antes de producir.</li><li>\u2705 Antes de producir te mandamos el boceto por WhatsApp para que lo apruebes.</li><li>\uD83E\uDDF5 Lo hacemos a mano en nuestro taller de Quito.</li><li>\uD83C\uDF81 Tu primer estampado de hasta 29 cm va gratis.</li><li>\uD83D\uDCBE Tu dise\xF1o se guarda solo en este dispositivo.</li></ul><button type="button" class="btn est-pedir ux-pedir">Pedir mi hoodie</button><div class="ux-gs2"><button type="button" class="btn ghost ux-g">\uD83D\uDCBE Guardar</button><button type="button" class="btn ghost ux-c">\uD83D\uDCE4 Compartir</button><button type="button" class="btn ghost ux-d">\u2B07 Descargar</button></div><span class="cot-n est-gs-msg" role="status"></span></div>'),
          col.appendChild(rev),
          ($(".ux-pedir", rev).onclick = abrir));
        function clic(sel) {
          var b = $(".est-cot " + sel, root);
          b && b.click();
        }
        (($(".ux-g", rev).onclick = function () {
          clic(".est-guardar");
        }),
          ($(".ux-c", rev).onclick = function () {
            clic(".est-compartir");
          }),
          ($(".ux-d", rev).onclick = function () {
            clic(".est-bajar");
          }));
        var nv = document.createElement("div");
        ((nv.className = "ux-nav"),
          (nv.innerHTML =
            '<button type="button" class="ux-ant">\u2190 Atr\xE1s</button><button type="button" class="ux-sig"></button>'),
          col.appendChild(nv));
        function ir(p, scroll) {
          ((paso = Math.max(0, Math.min(3, p))),
            marcarBloques(),
            $$("[data-s]", col).forEach(function (e) {
              e.hidden = +e.dataset.s !== paso;
            }),
            $$("button", nav).forEach(function (b) {
              var i = +b.dataset.p;
              (b.classList.toggle("on", i === paso),
                b.classList.toggle("hecho", i < paso),
                b.setAttribute("aria-current", i === paso ? "step" : "false"));
            }),
            ($(".ux-ant", nv).hidden = paso === 0));
          var sg = $(".ux-sig", nv);
          ((sg.hidden = paso === 3),
            (sg.textContent =
              "Siguiente: " + (NOMP[paso + 1] || "") + " \u2192"));
          var pn = $(".ux-pn", rev);
          if (
            (pn && (pn.textContent = NOM().toLowerCase()),
            paso === 3 && resumen(),
            scroll)
          ) {
            var y = nav.getBoundingClientRect().top,
              alto =
                window.innerWidth <= 860
                  ? colS.getBoundingClientRect().bottom
                  : 0;
            (y < alto || y > window.innerHeight * 0.8) &&
              window.scrollBy({ top: y - alto - 8, behavior: "smooth" });
          }
        }
        ($$("button", nav).forEach(function (b) {
          b.onclick = function () {
            ir(+b.dataset.p, !0);
          };
        }),
          ($(".ux-ant", nv).onclick = function () {
            ir(paso - 1, !0);
          }),
          ($(".ux-sig", nv).onclick = function () {
            ir(paso + 1, !0);
          }),
          ["selection:created", "selection:updated"].forEach(function (ev) {
            canvas.on(ev, function () {
              paso !== 2 && ir(2, !1);
            });
          }),
          ir(0, !1));
        var topV = -1,
          fijos = null;
        function buscarFijos() {
          fijos = [];
          for (
            var el = document.elementFromPoint(window.innerWidth / 2, 4);
            el && el !== document.body && el !== document.documentElement;
          ) {
            var ps = getComputedStyle(el).position;
            ((ps === "fixed" || ps === "sticky") &&
              !root.contains(el) &&
              fijos.push(el),
              (el = el.parentElement));
          }
        }
        function topFijo() {
          fijos || buscarFijos();
          var t = 0;
          (fijos.forEach(function (h) {
            var r = h.getBoundingClientRect();
            r.top <= 1 &&
              r.bottom > t &&
              r.bottom < window.innerHeight * 0.4 &&
              (t = Math.round(r.bottom));
          }),
            t !== topV &&
              ((topV = t), root.style.setProperty("--ux-top", t + "px")));
        }
        var rafT = 0;
        (window.addEventListener(
          "scroll",
          function () {
            rafT ||
              (rafT = requestAnimationFrame(function () {
                ((rafT = 0), topFijo());
              }));
          },
          { passive: !0 },
        ),
          window.addEventListener("resize", function () {
            ((fijos = null), topFijo(), fit());
          }),
          setTimeout(function () {
            (topFijo(), fit());
          }, 400));
        var zona = document.createElement("div");
        ((zona.className = "ux-zona"),
          (zona.innerHTML = "<span></span>"),
          stage.appendChild(zona));
        function pintarZona() {
          var a = (vistasP()[S.view] || {}).area || [0.3, 0.27, 0.7, 0.72];
          ((zona.style.left = a[0] * 100 + "%"),
            (zona.style.top = a[1] * 100 + "%"),
            (zona.style.width = (a[2] - a[0]) * 100 + "%"),
            (zona.style.height = (a[3] - a[1]) * 100 + "%"),
            ($("span", zona).textContent =
              P().cierre && S.view === "frente"
                ? "A un lado del cierre \xB7 m\xE1x. " + maxV("frente") + " cm"
                : esJog()
                  ? "Hasta " +
                    P().anchoMax +
                    " cm de ancho \xB7 " +
                    maxV(S.view) +
                    " de largo"
                  : (S.view === "espalda"
                      ? "Espalda completa \xB7 hasta " + maxV("espalda") + " cm"
                      : "Zona de estampado \xB7 m\xE1x. " +
                        maxV(S.view) +
                        " cm") +
                    (S.view === "frente" && P().bolsillo
                      ? " (bolsillo)"
                      : "")));
        }
        var mv0 = mostrarVista;
        mostrarVista = function (v, d) {
          (mv0(v, d), pintarZona());
        };
        function verZona(on) {
          stage.classList.toggle("ux-ver", !!on);
        }
        (canvas.on("object:moving", function () {
          verZona(!0);
        }),
          canvas.on("object:scaling", function () {
            verZona(!0);
          }),
          canvas.on("selection:created", function () {
            verZona(!0);
          }),
          canvas.on("selection:updated", function () {
            verZona(!0);
          }),
          canvas.on("selection:cleared", function () {
            verZona(!1);
          }),
          pintarZona());
        var cal = document.createElement("span");
        ((cal.className = "ux-cal"),
          (cal.hidden = !0),
          cal.setAttribute("role", "status"),
          stage.appendChild(cal));
        function semaforo() {
          var o = canvas.getActiveObject();
          if (!o || o.type !== "image" || !o.archivo || o.lib) {
            cal.hidden = !0;
            return;
          }
          var nit = Math.floor(Math.max(o.width, o.height) / 40),
            cm = cmOf(o);
          ((cal.hidden = !1),
            cm <= nit * 0.8
              ? ((cal.className = "ux-cal v"),
                (cal.textContent = "\u25CF Calidad: n\xEDtida"))
              : cm <= nit + 0.5
                ? ((cal.className = "ux-cal a"),
                  (cal.textContent = "\u25CF Calidad justa"))
                : ((cal.className = "ux-cal a"),
                  (cal.textContent = "\u25CF Borrosa: nosotros la mejoramos")));
        }
        var pnl = panel;
        ((panel = function () {
          (pnl(), semaforo());
        }),
          canvas.on("selection:cleared", semaforo));
        var autoT = null,
          autoOn = !1;
        setTimeout(function () {
          autoOn = !0;
        }, 2500);
        function zonas(c) {
          var z = {};
          (c.lista.forEach(function (t) {
            var k = ORDER.filter(function (v) {
              return NOMBRE[v] === t.vista;
            })[0];
            if (k) {
              var q = z[k] || (z[k] = { n: 0, p: 0 });
              (q.n++, (q.p += t.cobro));
            }
          }),
            $$(".est-views button", root).forEach(function (b) {
              var v = b.dataset.v,
                q = z[v],
                s = $("small", b);
              (s || ((s = document.createElement("small")), b.appendChild(s)),
                (s.textContent = q
                  ? q.p
                    ? money(q.p)
                    : ""
                  : "hasta " + maxV(v) + " cm"),
                b.classList.toggle("lleno", !!q));
            }));
          var zz = $(".ux-zonas", rev);
          zz &&
            ((zz.innerHTML = ORDER.map(function (v) {
              var q = z[v];
              return (
                '<button type="button" data-v="' +
                v +
                '"' +
                (q ? ' class="lleno"' : "") +
                "><b>" +
                NOMBRE[v] +
                "</b><span>" +
                (q
                  ? q.n +
                    " dise\xF1o" +
                    (q.n > 1 ? "s" : "") +
                    " \xB7 " +
                    (q.p ? money(q.p) : "")
                  : "Vac\xEDa \xB7 toca para agregar") +
                "</span></button>"
              );
            }).join("")),
            $$("button", zz).forEach(function (b) {
              b.onclick = function () {
                (loadView(b.dataset.v), ir(2, !0));
              };
            }));
        }
        var res0 = resumen;
        resumen = function () {
          var c = res0();
          return (
            zonas(c),
            autoOn &&
              window.__estAutoGuardar &&
              (clearTimeout(autoT),
              (autoT = setTimeout(window.__estAutoGuardar, 1200))),
            c
          );
        };
        var bt = $(".bar-t", root);
        bt && bt.setAttribute("aria-live", "polite");
        var GK = "ind_estacion_guia_v6",
          visto = !1;
        try {
          visto = !!sessionStorage.getItem(GK);
        } catch (x) {
          visto = !0;
        }
        if (!visto && !/^#(d|idea)=/.test(location.hash)) {
          var cc = document.createElement("div");
          ((cc.className = "ux-coach"),
            cc.setAttribute("role", "dialog"),
            cc.setAttribute("aria-label", "C\xF3mo funciona"),
            (cc.innerHTML =
              '<h3>As\xED de f\xE1cil</h3><ol><li><b>Elige</b> tu prenda y el color.</li><li><b>Agrega</b> dise\xF1os IND, tus fotos o un texto. Arr\xE1stralos con el dedo.</li><li><b>Revisa</b> el precio y pide: te mandamos el boceto por WhatsApp antes de producir.</li></ol><button type="button" class="btn">\xA1Empezar!</button>'),
            stage.appendChild(cc),
            ($(".btn", cc).onclick = function () {
              cc.remove();
              try {
                sessionStorage.setItem(GK, "1");
              } catch (x) {}
            }));
        }
      })(),
      (function () {
        var low = canvas.lowerCanvasEl,
          cont = low && low.parentNode;
        if (!cont) return;
        var ov = document.createElement("canvas");
        ((ov.className = "ux-real"),
          ov.setAttribute("aria-hidden", "true"),
          (ov.style.cssText =
            "position:absolute;left:0;top:0;pointer-events:none;visibility:hidden"),
          cont.insertBefore(ov, low.nextSibling));
        var LLV = "ind_estacion_real",
          on = !0;
        try {
          on = sessionStorage.getItem(LLV) !== "0";
        } catch (x) {}
        var bt = document.createElement("button");
        ((bt.type = "button"), (bt.className = "ux-realbtn"));
        var st = document.createElement("style");
        ((st.textContent =
          "#est .ux-realbtn{position:absolute;right:10px;top:10px;z-index:3;border:0;border-radius:999px;padding:6px 11px;font:800 12px Manrope,sans-serif;cursor:pointer;background:rgba(15,46,51,.82);color:#f6f0e4}#est .ux-realbtn.on{background:var(--lima);color:var(--fondo)}"),
          document.head.appendChild(st),
          stage.appendChild(bt));
        function boton() {
          (bt.classList.toggle("on", on),
            (bt.textContent = on ? "\u2728 Vista realista" : "Vista plana"),
            bt.setAttribute("aria-pressed", String(on)));
        }
        ((bt.onclick = function () {
          on = !on;
          try {
            sessionStorage.setItem(LLV, on ? "1" : "0");
          } catch (x) {}
          (boton(), on ? programar() : plano());
        }),
          boton());
        function caja(src, W, H, r) {
          var o = new Float32Array(W * H),
            o2 = new Float32Array(W * H),
            x,
            y,
            t,
            acc,
            d = 2 * r + 1;
          function cx(v) {
            return v < 0 ? 0 : v >= W ? W - 1 : v;
          }
          function cy(v) {
            return v < 0 ? 0 : v >= H ? H - 1 : v;
          }
          for (y = 0; y < H; y++) {
            var f = y * W;
            for (acc = 0, t = -r; t <= r; t++) acc += src[f + cx(t)];
            for (x = 0; x < W; x++)
              ((o[f + x] = acc / d),
                (acc += src[f + cx(x + r + 1)] - src[f + cx(x - r)]));
          }
          for (x = 0; x < W; x++) {
            for (acc = 0, t = -r; t <= r; t++) acc += o[cy(t) * W + x];
            for (y = 0; y < H; y++)
              ((o2[y * W + x] = acc / d),
                (acc += o[cy(y + r + 1) * W + x] - o[cy(y - r) * W + x]));
          }
          return o2;
        }
        var MAP = {};
        function mapas(V) {
          if (MAP[V.id]) return MAP[V.id];
          for (
            var n = BN * BN,
              L = V.L,
              m = V.m || 0.9,
              Lf = new Float32Array(n),
              i = 0;
            i < n;
            i++
          )
            Lf[i] = V.A[i] > 100 ? L[i] : m;
          for (
            var b1 = caja(caja(caja(Lf, BN, BN, 7), BN, BN, 7), BN, BN, 7),
              b2 = caja(Lf, BN, BN, 24),
              gx = new Float32Array(n),
              gy = new Float32Array(n),
              sh = new Float32Array(n),
              y = 1;
            y < BN - 1;
            y++
          )
            for (var x = 1; x < BN - 1; x++) {
              var k = y * BN + x;
              ((gx[k] = (b1[k + 1] - b1[k - 1]) * 0.5),
                (gy[k] = (b1[k + BN] - b1[k - BN]) * 0.5));
              var s = 1 + ((Lf[k] - b2[k]) / m) * 1.8 + (Lf[k] / m - 1) * 0.7;
              sh[k] = s < 0 ? 0 : s > 1.6 ? 1.6 : s;
            }
          var ks = Object.keys(MAP);
          return (
            ks.length > 5 && delete MAP[ks[0]],
            (MAP[V.id] = { gx: gx, gy: gy, sh: sh })
          );
        }
        function plano() {
          ((ov.style.visibility = "hidden"), (low.style.opacity = ""));
        }
        var moviendo = !1,
          tm = null;
        function programar() {
          (clearTimeout(tm), (tm = setTimeout(realista, 140)));
        }
        function realista() {
          if (!(!on || moviendo)) {
            var V = VD[S.prenda + "|" + S.view],
              objs = canvas.getObjects();
            if (!V || !V.L || !objs.length) {
              plano();
              return;
            }
            var W = low.width,
              H = low.height,
              z = W / SIZE,
              M = mapas(V),
              kk = BN / W,
              x0 = W,
              y0 = H,
              x1 = 0,
              y1 = 0,
              bor = [];
            (objs.forEach(function (o2) {
              var r = o2.getBoundingRect(!0, !0),
                a2 = [
                  r.left * z - 24,
                  r.top * z - 24,
                  (r.left + r.width) * z + 24,
                  (r.top + r.height) * z + 24,
                ];
              ((x0 = Math.min(x0, a2[0])),
                (y0 = Math.min(y0, a2[1])),
                (x1 = Math.max(x1, a2[2])),
                (y1 = Math.max(y1, a2[3])),
                o2.tecnica === "bordado" &&
                  bor.push([a2[0] + 24, a2[1] + 24, a2[2] - 24, a2[3] - 24]));
            }),
              (x0 = Math.max(0, Math.floor(x0))),
              (y0 = Math.max(0, Math.floor(y0))),
              (x1 = Math.min(W, Math.ceil(x1))),
              (y1 = Math.min(H, Math.ceil(y1))));
            var bw = x1 - x0,
              bh = y1 - y0;
            if (bw < 2 || bh < 2) {
              plano();
              return;
            }
            for (
              var src = low.getContext("2d").getImageData(x0, y0, bw, bh).data,
                out = new ImageData(bw, bh),
                o = out.data,
                K = 2600 / kk,
                LIM = W * 0.003,
                rt = Math.max(1, Math.round(((z * SIZE) / 600) * 1.2)),
                y = 0;
              y < bh;
              y++
            )
              for (
                var Y = y0 + y, by = Math.min(BN - 1, (Y * kk) | 0), x = 0;
                x < bw;
                x++
              ) {
                var X = x0 + x,
                  bi = by * BN + Math.min(BN - 1, (X * kk) | 0),
                  p = (y * bw + x) * 4;
                if (V.A[bi] < 100) {
                  ((o[p] = src[p]),
                    (o[p + 1] = src[p + 1]),
                    (o[p + 2] = src[p + 2]),
                    (o[p + 3] = src[p + 3]));
                  continue;
                }
                for (var esB = !1, q = 0; q < bor.length; q++) {
                  var b = bor[q];
                  if (X >= b[0] && X <= b[2] && Y >= b[1] && Y <= b[3]) {
                    esB = !0;
                    break;
                  }
                }
                var f = esB ? 0.25 : 1,
                  ddx = M.gx[bi] * K * f,
                  ddy = M.gy[bi] * K * f;
                ((ddx = ddx > LIM ? LIM : ddx < -LIM ? -LIM : ddx),
                  (ddy = ddy > LIM ? LIM : ddy < -LIM ? -LIM : ddy));
                var sx2 = Math.round(x + ddx),
                  sy = Math.round(y + ddy);
                if (!(sx2 < 0 || sy < 0 || sx2 >= bw || sy >= bh)) {
                  var j = (sy * bw + sx2) * 4,
                    a = src[j + 3];
                  if (a) {
                    var s = M.sh[bi],
                      sombra = 0.18 + 0.82 * s;
                    sombra = sombra < 0.25 ? 0.25 : sombra > 1 ? 1 : sombra;
                    var luz = s > 1.04 ? (s - 1.04) * 0.3 : 0;
                    luz > 1 && (luz = 1);
                    var h = ((X * 73856093) ^ (Y * 19349663)) >>> 0,
                      gr = 1 + ((h % 1e3) / 1e3 - 0.5) * 0.09,
                      ex = 1;
                    if (esB) {
                      ex = (((X + Y) / rt) | 0) % 2 ? 1.1 : 0.9;
                      var j2 =
                          (Math.max(0, sy - rt) * bw + Math.max(0, sx2 - rt)) *
                          4,
                        j3 =
                          (Math.min(bh - 1, sy + rt) * bw +
                            Math.min(bw - 1, sx2 + rt)) *
                          4,
                        e = (src[j2 + 3] - src[j3 + 3]) / 255;
                      ex += e * 0.35;
                    }
                    for (var c = 0; c < 3; c++) {
                      var v = (src[j + c] / 255) * sombra * gr * ex;
                      ((v = 1 - (1 - v) * (1 - luz)),
                        (o[p + c] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255));
                    }
                    o[p + 3] = a * (esB ? 1 : 0.97);
                  }
                }
              }
            ((ov.width = W),
              (ov.height = H),
              (ov.style.width = low.style.width),
              (ov.style.height = low.style.height),
              ov.getContext("2d").putImageData(out, x0, y0),
              (low.style.opacity = "0"),
              (ov.style.visibility = "visible"));
          }
        }
        (canvas.on("after:render", function () {
          !moviendo && on && programar();
        }),
          ["object:moving", "object:scaling", "object:rotating"].forEach(
            function (ev) {
              canvas.on(ev, function () {
                moviendo || ((moviendo = !0), plano());
              });
            },
          ),
          canvas.on("mouse:up", function () {
            moviendo && ((moviendo = !1), programar());
          }),
          canvas.on("text:editing:entered", function () {
            ((moviendo = !0), plano());
          }),
          canvas.on("text:editing:exited", function () {
            ((moviendo = !1), programar());
          }));
      })(),
      (function () {
        var sel = $(".est-sel", root),
          col = $(".col-panel", root);
        if (!sel || !col) return;
        root.classList.add("ux7");
        var movil = window.matchMedia("(max-width:860px)");
        function evento(n) {
          try {
            window.clarity && window.clarity("event", n);
          } catch (x) {}
        }
        window.__estEvento = evento;
        var st = document.createElement("style");
        ((st.textContent =
          "#est .u7-hist{position:absolute;left:10px;top:10px;z-index:4;display:flex;gap:6px}#est .u7-hist button{width:40px;height:40px;border-radius:50%;border:0;background:rgba(15,46,51,.88);color:var(--crema);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}#est .u7-hist button:disabled{opacity:.28;cursor:default}#est .u7-hist svg{width:19px;height:19px;display:block}#est .u7-ideas{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}#est .u7-ideas button{display:block;text-align:left;background:var(--papel);border:3px solid transparent;border-radius:16px;padding:0 0 8px;cursor:pointer;overflow:hidden;color:var(--fondo);font:800 12.5px/1.25 Manrope,sans-serif}#est .u7-ideas i{display:block!important;width:100%;aspect-ratio:1;background-repeat:no-repeat;margin-bottom:6px}#est .u7-ideas span{display:block;padding:0 9px}#est .u7-ideas small{display:block;padding:0 9px;font:700 12px Manrope,sans-serif;color:#3f6363}#est .u7-ideas button.on,#est .u7-ideas button:hover{border-color:var(--lima)}#est .u7-esc{display:block;width:100%;min-height:46px;border-radius:12px;border:2px solid rgba(246,240,228,.4);background:var(--fondo);color:var(--crema);font:700 16px Manrope,sans-serif;padding:8px 12px;margin:0 0 10px;resize:none}#est .u7-esc:focus{outline:none;border-color:var(--lima)}#est .u7-fila{display:flex;gap:8px;overflow-x:auto;padding:3px 3px 8px;scrollbar-width:thin}#est .u7-fila button{flex:0 0 auto;cursor:pointer}#est .u7-letras button{background:transparent;color:var(--crema);border:2px solid rgba(246,240,228,.35);border-radius:12px;min-height:44px;padding:4px 14px;font-size:18px;white-space:nowrap}#est .u7-letras button.on{background:var(--lima);border-color:var(--lima);color:var(--fondo)}#est .u7-tintas button{width:36px;height:36px;border-radius:50%;border:2px solid rgba(246,240,228,.45);padding:0}#est .u7-tintas button.on{outline:3px solid var(--lima);outline-offset:1px}#est.ux7 .est-txtops .est-font{display:none}#est.ux7 .est-txtops{display:block}#est.ux7 .est-tintaprop{flex:0 0 auto;display:flex;align-items:center;gap:10px;font:700 13px Manrope,sans-serif;margin-top:2px}#est .est-fixcol{display:inline-block;margin:6px 0 0;background:var(--lima);color:var(--fondo);border:0;border-radius:999px;padding:9px 14px;font:800 13px Manrope,sans-serif;cursor:pointer}#est .u7-cab,#est .u7-tabs{display:none}#est.ux7 .lib-tabs button,#est.ux7 .tools button,#est.ux7 .est-tec button{min-height:42px}#est.ux7 button:focus-visible,#est-sum button:focus-visible{outline:3px solid var(--lima,#d7ff3a);outline-offset:2px}@media(min-width:861px){#est.ux7 .col-stage .stage{width:min(100%,calc(100vh - var(--ux-top,0px) - 110px));min-width:340px;margin:0 auto}}@media(max-width:860px){#est.ux7 .hero{padding:24px 18px 26px}#est.ux7 .hero h1{font-size:clamp(50px,15vw,96px)}#est.ux7 .hero .mano{display:none}#est.ux7 .hero .sub{margin-bottom:16px;font-size:15.5px;line-height:1.45}#est.ux7 .regalo{margin-top:20px;padding:10px 14px}#est.ux7 .regalo b{font-size:26px}#est.ux7 #armador{padding-top:26px}#est.ux7 #armador>.sello{display:none}#est.ux7 #armador>h2{font-size:34px}#est.ux7 .est-prenda-b{display:grid;grid-template-columns:1fr 1fr}#est.ux7 .est-prenda-b button{white-space:normal;line-height:1.2;padding:7px 8px}#est.ux7 .u7-fila{scrollbar-width:none;padding-bottom:4px}#est.ux7 .u7-esc{margin-bottom:6px}#est.ux7 .est-views{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}#est.ux7 .est-views button{padding:5px 2px;font-size:11.5px;white-space:nowrap;border-radius:12px;min-height:42px}#est.ux7 .est-views button small{font-size:10px}#est.ux7 .est-lib-tabs,#est.ux7 .est-frases .lib-tabs,#est.ux7 .est-pos-b{flex-wrap:nowrap;overflow-x:auto;padding-bottom:8px;margin-right:-6px}#est.ux7 .u7-ideas{display:flex;overflow-x:auto;padding-bottom:8px;margin-right:-6px;scroll-snap-type:x proximity}#est.ux7 .u7-ideas button{flex:0 0 132px;scroll-snap-align:start}#est.ux7 .est-sel{position:fixed;left:0;right:0;bottom:0;z-index:2147482000;margin:0;padding:8px 14px calc(12px + env(safe-area-inset-bottom,0px));background:var(--fondo2);border-top:3px solid var(--lima);border-radius:18px 18px 0 0;box-shadow:0 -12px 30px rgba(0,0,0,.45);max-height:46vh;overflow-y:auto}#est.ux7 .u7-cab{display:flex;align-items:center;gap:10px;margin-bottom:6px}#est .u7-cab .u7-n{flex:1;min-width:0;font:800 13.5px Manrope,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#est .u7-cab .est-total{font:400 26px/1 Anton,Impact,sans-serif;color:var(--lima)}#est .u7-cab button{min-height:40px;border-radius:999px;border:0;background:var(--lima);color:var(--fondo);font:800 14px Manrope,sans-serif;padding:0 16px;cursor:pointer}#est.ux7 .u7-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin-bottom:8px}#est .u7-tabs button{min-height:44px;border:0;border-radius:12px;background:transparent;color:var(--mute);font:800 12px Manrope,sans-serif;cursor:pointer;padding:4px 2px}#est .u7-tabs button.on{background:var(--fondo);color:var(--lima)}#est .u7-tabs button[data-t=quitar]{color:#ffb3a3}#est.ux7 .est-sel [data-u7]{display:none!important}" +
          ["tinta", "tamano", "lugar", "tecnica", "fondo", "letra", "mas"]
            .map(function (t) {
              return (
                "#est.ux7 .est-sel[data-tab=" +
                t +
                "] [data-u7=" +
                t +
                "]:not([hidden])"
              );
            })
            .join(",") +
          "{display:block!important}#est.ux7 .est-sel[data-tab=mas] .tools{display:flex!important}#est.ux7 .est-sel[data-tab=tecnica] .est-tec{display:flex!important}#est.ux7 .est-sel[data-tab=mas] .est-txt2:not([hidden]){display:grid!important;margin:0 0 12px}#est.ux7 .est-sel .tam{margin:2px 0 6px}#est.ux7 .est-sel .tam input{height:34px}#est.ux7 .est-sel .est-pos{margin-top:0}#est.ux7 .est-aviso:empty{display:none}html.u7-bandeja .whatsapp-float{display:none!important}html.u7-bandeja #est .bar{visibility:hidden}#est.ux7.u7-ed .col-panel{padding-bottom:210px}}#est-sum .u7-fotos{display:flex;gap:8px;margin:12px 0 0;overflow-x:auto}#est-sum .u7-fotos figure{flex:1 1 0;min-width:120px;max-width:220px;margin:0;position:relative}#est-sum .u7-fotos canvas{width:100%;height:auto;display:block;border-radius:14px}#est-sum .u7-fotos figcaption{position:absolute;left:6px;bottom:6px;background:rgba(15,46,51,.85);color:#f6f0e4;border-radius:6px;padding:2px 7px;font:700 11px Manrope,sans-serif}#est-sum .u7-nota{display:block;background:rgba(215,255,58,.1);border:1px solid rgba(215,255,58,.4);border-radius:12px;padding:10px 12px;margin:12px 0 0;font:600 13.5px/1.45 Manrope,sans-serif;color:#f6f0e4}#est-sum .u7-nota[hidden]{display:none}#est-sum .u7-nota button{display:block;background:none;border:0;color:#d7ff3a;font:800 13.5px Manrope,sans-serif;text-decoration:underline;padding:6px 0 0;cursor:pointer}#est-sum .tal.falta{outline:2px dashed #ff5a36;outline-offset:6px;border-radius:12px}#est-sum .tal button{min-height:42px}"),
          document.head.appendChild(st));
        var tec = $(".est-tec", sel),
          lblTec = tec.previousElementSibling,
          tam = $(".est-rango", sel).closest(".tam");
        [
          [lblTec, "tecnica"],
          [tec, "tecnica"],
          [$(".est-bordado", sel), "tecnica"],
          [tam, "tamano"],
          [$(".est-fondo", sel), "fondo"],
          [$(".est-txtops", sel), "letra"],
          [$(".est-txt2", sel), "mas"],
          [$(".est-pos", sel), "lugar"],
          [$(".tools", sel), "mas"],
        ].forEach(function (p) {
          p[0] && (p[0].dataset.u7 = p[1]);
        });
        var cab = document.createElement("div");
        ((cab.className = "u7-cab"),
          (cab.innerHTML =
            '<span class="u7-n"></span><b class="est-total">$20</b><button type="button">Listo</button>'));
        var tabs = document.createElement("div");
        ((tabs.className = "u7-tabs"),
          tabs.setAttribute("role", "tablist"),
          sel.insertBefore(tabs, sel.firstChild),
          sel.insertBefore(cab, tabs),
          ($("button", cab).onclick = function () {
            var o = canvas.getActiveObject();
            (o && o.isEditing && o.exitEditing(),
              canvas.discardActiveObject(),
              canvas.requestRenderAll(),
              panel());
          }));
        var ultimo = null,
          ultTabs = "",
          TL = [
            ["Negro", "#17140f"],
            ["Crema", "#f3ead7"],
            ["Blanco", "#ffffff"],
            ["Vino", "#7a1420"],
            ["Rojo", "#c8281e"],
            ["Rosa", "#f6cdd6"],
            ["Caf\xE9", "#4a2413"],
            ["Arena", "#c9ac7c"],
            ["Mostaza", "#d9a233"],
            ["Verde bosque", "#1f4a36"],
            ["Salvia", "#a3b18a"],
            ["Azul marino", "#1b2a52"],
            ["Azul cielo", "#bcd3e6"],
            ["Lila", "#b9a3d0"],
          ];
        window.__estTinta = function (h) {
          var q = TL.find(function (t) {
            return t[1] === h;
          });
          return q ? q[0] + " " + h : h;
        };
        var td = document.createElement("div");
        ((td.dataset.u7 = "tinta"),
          (td.className = "u7-tl"),
          (td.innerHTML =
            '<span class="u7-tn" role="status"></span><div class="u7-tls" role="group" aria-label="Color de la tinta">' +
            TL.map(function (t) {
              return (
                '<button type="button" data-c="' +
                t[1] +
                '" aria-label="Tinta ' +
                t[0] +
                '" title="' +
                t[0] +
                '" style="background:' +
                t[1] +
                '"></button>'
              );
            }).join("") +
            "</div>"),
          sel.appendChild(td));
        function marcaTinta(o) {
          $$("button", td).forEach(function (b) {
            var on = b.dataset.c === o._tv;
            (b.classList.toggle("on", on), b.setAttribute("aria-pressed", on));
          });
          var q = TL.find(function (t) {
              return t[1] === o._tv;
            }),
            g = fondoDe(S.view).hex,
            dif = Math.abs(lumi(g) - lumi(o._tv || "#000000"));
          $(".u7-tn", td).textContent =
            "Tinta " + (q ? q[0].toLowerCase() : "") + (dif < 0.16, "");
        }
        $$("button", td).forEach(function (b) {
          b.onclick = function () {
            var o = canvas.getActiveObject();
            esTin(o) &&
              ((o.tinta = b.dataset.c),
              (o.fija = 1),
              tintar(o).then(function () {
                (canvas.requestRenderAll(), saveView(), panel(), resumen());
              }),
              window.__estEvento && window.__estEvento("est_tinta"));
          };
        });
        function tab(t) {
          ((sel.dataset.tab = t),
            $$("button", tabs).forEach(function (b) {
              var on = b.dataset.t === t;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-selected", on));
            }),
            (sel.scrollTop = 0));
        }
        function pestanas(o) {
          var l = [];
          (o.type === "i-text" && l.push(["letra", "Texto"]),
            esTin(o) && l.push(["tinta", "Tinta"]),
            l.push(
              ["tamano", "Tama\xF1o"],
              ["lugar", "Lugar"],
              ["tecnica", "Acabado"],
            ),
            o.type === "image" && o.archivo && l.push(["fondo", "Fondo"]),
            l.push(["mas", "M\xE1s"], ["quitar", "Quitar"]));
          var k = l
            .map(function (x) {
              return x[0];
            })
            .join();
          k !== ultTabs &&
            ((ultTabs = k),
            (tabs.innerHTML = l
              .map(function (x) {
                return (
                  '<button type="button" role="tab" data-t="' +
                  x[0] +
                  '">' +
                  x[1] +
                  "</button>"
                );
              })
              .join("")),
            $$("button", tabs).forEach(function (b) {
              b.onclick = function () {
                if (b.dataset.t === "quitar") {
                  $(".est-borrar", sel).click();
                  return;
                }
                tab(b.dataset.t);
              };
            }));
        }
        var panelV = panel;
        ((panel = function () {
          panelV();
          var o = canvas.getActiveObject(),
            on = !!o && !sel.hidden;
          if (
            (root.classList.toggle("u7-ed", on),
            document.documentElement.classList.toggle(
              "u7-bandeja",
              on && movil.matches,
            ),
            !o)
          ) {
            ultimo = null;
            return;
          }
          if (
            (pestanas(o),
            o !== ultimo &&
              ((ultimo = o),
              tab(
                o.type === "i-text" ? "letra" : esTin(o) ? "tinta" : "tamano",
              ),
              movil.matches))
          ) {
            var ya7 = stage.getBoundingClientRect(),
              tp =
                parseInt(getComputedStyle(root).getPropertyValue("--ux-top")) ||
                110;
            (ya7.top > tp + 60 || ya7.top < 0) &&
              window.scrollBy({ top: ya7.top - tp - 12, behavior: "smooth" });
          }
          (($(".u7-n", cab).textContent =
            o.type === "i-text"
              ? "\xAB" + String(txtDe(o) || "").slice(0, 24) + "\xBB"
              : o.nombre || "Tu imagen"),
            o.type === "i-text" && pintarTexto(o),
            esTin(o) && marcaTinta(o));
        }),
          $$(".ux-pasos button,.ux-nav button", root).forEach(function (b) {
            b.addEventListener("click", function () {
              (canvas.discardActiveObject(),
                canvas.requestRenderAll(),
                panel(),
                abreLib());
            });
          }));
        var PR = [
            "left",
            "top",
            "scaleX",
            "scaleY",
            "angle",
            "fill",
            "fontFamily",
            "text",
            "stroke",
            "strokeWidth",
            "paintFirst",
          ],
          EX = [
            "tinta",
            "fija",
            "_tk",
            "_tv",
            "_tid",
            "tecnica",
            "sinFondo",
            "metodo",
            "tol",
            "huecos",
            "curva",
            "borrado",
            "apil",
            "lineHeight",
          ],
          H = [],
          hi = -1,
          aplicando = !1,
          tH = null,
          uid = 0,
          ic = function (d) {
            return (
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              d +
              "</svg>"
            );
          },
          hb = document.createElement("div");
        ((hb.className = "u7-hist"),
          (hb.innerHTML =
            '<button type="button" class="u7-des" aria-label="Deshacer" title="Deshacer (Ctrl+Z)" disabled>' +
            ic(
              '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
            ) +
            '</button><button type="button" class="u7-reh" aria-label="Rehacer" title="Rehacer (Ctrl+Y)" disabled>' +
            ic(
              '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
            ) +
            "</button>"),
          stage.appendChild(hb));
        function foto() {
          saveView();
          var s = {
              v: S.view,
              p: S.prenda,
              c: S.color.name,
              z: JSON.stringify(S.partes),
              st: {},
            },
            f = [s.p, s.c, s.z];
          return (
            ORDER.forEach(function (v) {
              s.st[v] = (S.states[v] || []).map(function (o) {
                o._u || (o._u = ++uid);
                var r = {
                  o: o,
                  p: {},
                  e: {},
                  src: o.type === "image" && o.getSrc ? o.getSrc() : null,
                };
                return (
                  PR.forEach(function (k) {
                    r.p[k] = o[k];
                  }),
                  EX.forEach(function (k) {
                    r.e[k] = o[k];
                  }),
                  f.push(
                    v,
                    o._u,
                    PR.map(function (k) {
                      var x = o[k];
                      return typeof x == "number" ? x.toFixed(4) : x;
                    }).join("~"),
                    EX.map(function (k) {
                      return o[k] || "";
                    }).join("~"),
                    r.src ? r.src.length + r.src.slice(-24) : "",
                  ),
                  r
                );
              });
            }),
            (s.f = f.join("|")),
            s
          );
        }
        function botones() {
          (($(".u7-des", hb).disabled = hi < 1),
            ($(".u7-reh", hb).disabled = hi >= H.length - 1));
        }
        function anotar() {
          if (!aplicando) {
            var o = canvas.getActiveObject();
            if (!(o && (o.isEditing || o.type === "activeSelection"))) {
              var s = foto();
              (hi >= 0 && H[hi].f === s.f) ||
                ((H = H.slice(0, hi + 1)),
                H.push(s),
                H.length > 40 && H.shift(),
                (hi = H.length - 1),
                botones());
            }
          }
        }
        function ya() {
          (clearTimeout(tH), anotar());
        }
        function volver(i) {
          if (!(i < 0 || i >= H.length || aplicando)) {
            ((aplicando = !0), (hi = i));
            var s = H[i],
              ps = [];
            (canvas.discardActiveObject(),
              s.p !== S.prenda &&
                window.__estSetPrenda &&
                window.__estSetPrenda(s.p, !0),
              canvas.remove.apply(canvas, canvas.getObjects()));
            var nuevo = {};
            (ORDER.forEach(function (v) {
              nuevo[v] = s.st[v].map(function (r) {
                var o = r.o;
                return (
                  EX.forEach(function (k) {
                    o[k] = r.e[k];
                  }),
                  r.src &&
                    o.getSrc() !== r.src &&
                    ps.push(
                      new Promise(function (ok) {
                        o.setSrc(r.src, function () {
                          (o.set(r.p), o.setCoords(), ok());
                        });
                      }),
                    ),
                  o.set(r.p),
                  o.type === "i-text" &&
                    (window.__estCurvar
                      ? window.__estCurvar(o, r.e.curva || 0)
                      : o.initDimensions(),
                    o.set({ left: r.p.left, top: r.p.top })),
                  (o.dirty = !0),
                  o.setCoords(),
                  o
                );
              });
            }),
              Promise.all(ps)
                .then(function () {
                  return cargarVista(s.v);
                })
                .then(function () {
                  var c = coloresP().find(function (x) {
                    return x.name === s.c;
                  });
                  (canvas.remove.apply(canvas, canvas.getObjects()),
                    (S.states = nuevo),
                    (S.partes = JSON.parse(s.z)),
                    c && (S.color = c),
                    mostrarVista(s.v),
                    c && setColor(c),
                    resumen(),
                    setTimeout(function () {
                      ((H[hi] = foto()),
                        (aplicando = !1),
                        clearTimeout(tH),
                        botones());
                    }, 80));
                })
                .catch(function () {
                  ((aplicando = !1), botones());
                }),
              botones());
          }
        }
        (($(".u7-des", hb).onclick = function () {
          (ya(), volver(hi - 1));
        }),
          ($(".u7-reh", hb).onclick = function () {
            volver(hi + 1);
          }));
        var resV = resumen;
        ((resumen = function () {
          var c = resV();
          return (
            retintar().then(function (si) {
              si && !aplicando && !S.cargando && resumen();
            }),
            clearTimeout(tH),
            (tH = setTimeout(anotar, 350)),
            $$(".bar .abrir", root).forEach(function (b) {
              var n = c.lista.length,
                t = b.lastChild;
              t &&
                t.nodeType === 3 &&
                (t.nodeValue =
                  n === 1 ? " topping \u25B4" : " toppings \u25B4");
            }),
            c
          );
        }),
          document.addEventListener("keydown", function (e) {
            var a = document.activeElement,
              o = canvas.getActiveObject();
            if (!(
              sum.classList.contains("on") ||
              (a &&
                /INPUT|TEXTAREA|SELECT/.test(a.tagName) &&
                a.type !== "range") ||
              (o && o.isEditing)
            )) {
              var k = e.key.toLowerCase(),
                cm = e.ctrlKey || e.metaKey,
                r = root.getBoundingClientRect();
              if (!(r.bottom < 0 || r.top > innerHeight)) {
                if (cm && k === "z") {
                  (e.preventDefault(),
                    e.shiftKey ? volver(hi + 1) : (ya(), volver(hi - 1)));
                  return;
                }
                if (cm && k === "y") {
                  (e.preventDefault(), volver(hi + 1));
                  return;
                }
                if (!(!o || cm || (a && a.type === "range"))) {
                  if (k === "delete" || k === "backspace") {
                    (e.preventDefault(), $(".est-borrar", root).click());
                    return;
                  }
                  var d = {
                    arrowleft: [-1, 0],
                    arrowright: [1, 0],
                    arrowup: [0, -1],
                    arrowdown: [0, 1],
                  }[k];
                  if (d) {
                    e.preventDefault();
                    var m = e.shiftKey ? 10 : 2;
                    (o.set({ left: o.left + d[0] * m, top: o.top + d[1] * m }),
                      o.setCoords(),
                      canvas.requestRenderAll(),
                      saveView(),
                      resumen());
                  }
                }
              }
            }
          }));
        var EXTRA = [
            "Permanent Marker",
            "Bangers",
            "Dancing Script",
            "Monoton",
            "Rye",
            "DM Serif Display",
            "Audiowide",
            "Press Start 2P",
          ],
          lk = document.createElement("link");
        ((lk.rel = "stylesheet"),
          (lk.href =
            "https://fonts.googleapis.com/css2?" +
            EXTRA.map(function (f) {
              return "family=" + f.replace(/ /g, "+");
            }).join("&") +
            "&display=swap"),
          document.head.appendChild(lk),
          EXTRA.forEach(function (f) {
            FONTS.indexOf(f) < 0 && FONTS.push(f);
          }),
          ($(".est-font", root).innerHTML = FONTS.map(function (f) {
            return "<option>" + f + "</option>";
          }).join("")));
        var TINTAS = [
            ["Blanco", "#ffffff"],
            ["Negro", "#111111"],
            ["Dorado", "#c9a227"],
            ["Amarillo", "#ffd23d"],
            ["Rojo", "#d7263d"],
            ["Coral", "#ff5a36"],
            ["Rosa", "#ff8fb8"],
            ["Morado", "#6f3cc3"],
            ["Azul", "#2f5bff"],
            ["Celeste", "#7cc7f2"],
            ["Verde", "#1f8a4c"],
            ["Lima", "#d7ff3a"],
          ],
          tx = $(".est-txtops", sel),
          ti = $(".est-tcolor", tx),
          caja = document.createElement("div");
        ((caja.innerHTML =
          '<textarea class="u7-esc" rows="1" maxlength="80" aria-label="Escribe tu texto" placeholder="Escribe tu texto"></textarea><div class="u7-fila u7-letras" aria-label="Tipo de letra">' +
          FONTS.map(function (f) {
            return (
              '<button type="button" data-f="' +
              f +
              '" aria-label="Letra ' +
              f +
              '" style="font-family:\'' +
              f +
              "'\">Aa \xD1</button>"
            );
          }).join("") +
          '</div><div class="u7-fila u7-tintas" aria-label="Color de la letra">' +
          TINTAS.map(function (c) {
            return (
              '<button type="button" data-c="' +
              c[1] +
              '" aria-label="' +
              c[0] +
              '" title="' +
              c[0] +
              '" style="background:' +
              c[1] +
              '"></button>'
            );
          }).join("") +
          "</div>"),
          tx.insertBefore(caja, tx.firstChild));
        var pr = document.createElement("label");
        ((pr.className = "est-tintaprop"),
          pr.appendChild(document.createTextNode("Otro")),
          $(".u7-tintas", caja).appendChild(pr),
          pr.appendChild(ti));
        var esc7 = $(".u7-esc", caja);
        function pintarTexto(o) {
          (document.activeElement !== esc7 && (esc7.value = txtDe(o)),
            (esc7.rows = Math.min(3, String(txtDe(o)).split("\n").length)),
            $$(".u7-letras button", caja).forEach(function (b) {
              b.classList.toggle("on", b.dataset.f === o.fontFamily);
            }),
            $$(".u7-tintas button", caja).forEach(function (b) {
              b.classList.toggle(
                "on",
                b.dataset.c === String(o.fill).toLowerCase(),
              );
            }));
        }
        (esc7.addEventListener("focus", function () {
          (esc7.value === "TU TEXTO" ||
            /TU (NOMBRE|APELLIDO)/.test(esc7.value)) &&
            esc7.select();
        }),
          esc7.addEventListener("input", function () {
            var o = canvas.getActiveObject();
            !o ||
              o.type !== "i-text" ||
              (o.set(
                "text",
                o.apil ? apilar(esc7.value || " ") : esc7.value || " ",
              ),
              o.curva && window.__estCurvar && window.__estCurvar(o, o.curva),
              cabe(o),
              o.setCoords(),
              canvas.requestRenderAll(),
              saveView(),
              panel(),
              resumen());
          }));
        function cabe(o) {
          var l = Math.min(tope(o, S.view), 60),
            k = cmOf(o);
          k > l &&
            (o.set({
              scaleX: ((o.scaleX * l) / k) * 0.995,
              scaleY: ((o.scaleY * l) / k) * 0.995,
            }),
            o.setCoords());
        }
        function letraLista(o) {
          var f = o.fontFamily;
          return document.fonts
            ? document.fonts
                .load('64px "' + f + '"', String(o.text || "A"))
                .then(function () {
                  o.fontFamily === f &&
                    (fabric.util.clearFabricFontCache(f),
                    o.curva && window.__estCurvar
                      ? window.__estCurvar(o, o.curva)
                      : o.initDimensions(),
                    (o.dirty = !0),
                    o.setCoords(),
                    canvas.requestRenderAll());
                })
                .catch(function () {})
            : Promise.resolve();
        }
        (canvas.on("object:added", function (e) {
          var o = e.target;
          o &&
            o.type === "i-text" &&
            o._lf !== o.fontFamily &&
            ((o._lf = o.fontFamily), letraLista(o));
        }),
          $$(".u7-letras button", caja).forEach(function (b) {
            b.onclick = function () {
              var o = canvas.getActiveObject();
              !o ||
                o.type !== "i-text" ||
                (o.set("fontFamily", b.dataset.f),
                (o._lf = b.dataset.f),
                panel(),
                letraLista(o).then(function () {
                  (cabe(o),
                    canvas.requestRenderAll(),
                    saveView(),
                    panel(),
                    resumen());
                }));
            };
          }),
          $$(".u7-tintas button", caja).forEach(function (b) {
            b.onclick = function () {
              var o = canvas.getActiveObject();
              !o ||
                o.type !== "i-text" ||
                (o.set("fill", b.dataset.c),
                canvas.requestRenderAll(),
                saveView(),
                panel(),
                resumen());
            };
          }),
          ti.addEventListener("change", function () {
            (saveView(), panel(), resumen());
          }),
          canvas.on("object:added", function (e) {
            e.target &&
              e.target.setControlsVisibility &&
              e.target.setControlsVisibility({
                mt: !1,
                mb: !1,
                ml: !1,
                mr: !1,
              });
          }),
          col.addEventListener(
            "click",
            function (e) {
              var g = $(".ux-coach .btn", root);
              g && e.target.closest("button,label,input") && g.click();
            },
            !0,
          ),
          root.addEventListener("click", function (e) {
            var b = e.target.closest && e.target.closest(".est-fixcol");
            if (b) {
              var c = coloresP().find(function (x) {
                return x.name === b.dataset.c;
              });
              c && (setColor(c), panel());
            }
          }));
        var lib = $(".est-lib", root),
          fr = $(".est-frases", root),
          lb = $(".est-libbtn", root),
          abierta = !1;
        lib && fr && lib.parentNode.insertBefore(fr, lib.nextSibling);
        function abreLib() {
          var on = $('.ux-pasos button[data-p="2"]', root);
          abierta ||
            !lb ||
            !lib ||
            !on ||
            !on.classList.contains("on") ||
            ((abierta = !0), lib.hidden && lb.click());
        }
        var desc = $(".est-sum-desc", sum),
          fotos = document.createElement("div");
        ((fotos.className = "u7-fotos"),
          desc.parentNode.insertBefore(fotos, desc.nextSibling));
        var dl = $(".est-sum-dl", sum),
          nota = document.createElement("div"),
          vac = document.createElement("div");
        ((nota.className = vac.className = "u7-nota"),
          (nota.innerHTML =
            '\xBFQuieres 2 o m\xE1s hoodies corte regular? Desde 2 te salen a $18 cada uno.<button type="button">Cotizar por cantidad</button>'),
          (vac.innerHTML =
            'Todav\xEDa no le pones ning\xFAn dise\xF1o, y tu primer estampado va gratis.<button type="button">Agregar mi dise\xF1o</button>'),
          dl.parentNode.insertBefore(vac, dl),
          dl.parentNode.insertBefore(nota, $(".tot", sum).nextSibling),
          ($("button", nota).onclick = function () {
            cerrar();
            var q = document.getElementById("cotiza");
            q && q.scrollIntoView({ behavior: "smooth" });
          }),
          ($("button", vac).onclick = function () {
            cerrar();
            var b = $('.ux-pasos button[data-p="2"]', root);
            b && b.click();
          }),
          (window.__estAlAbrir = function () {
            var c = calcular(),
              vs = ORDER.filter(function (v) {
                return (S.states[v] || []).length;
              });
            (vs.length || (vs = ["frente"]),
              (nota.hidden = S.prenda !== "hoodie-regular"),
              (vac.hidden = c.lista.length > 0),
              (fotos.innerHTML = ""),
              Promise.all(
                vs.map(function (v) {
                  return vistaPNG(v, 440);
                }),
              ).then(function (cs) {
                ((fotos.innerHTML = ""),
                  cs.forEach(function (cv, i) {
                    var f = document.createElement("figure"),
                      t = document.createElement("figcaption");
                    ((t.textContent = NOMBRE[vs[i]]),
                      f.appendChild(cv),
                      f.appendChild(t),
                      fotos.appendChild(f));
                  }));
              }),
              evento("est_resumen"));
          }),
          $$(".ux-pasos button", root).forEach(function (b) {
            b.addEventListener("click", function () {
              evento("est_paso_" + (+b.dataset.p + 1));
            });
          }),
          $(".est-subir input", root).addEventListener("change", function () {
            evento("est_sube_foto");
          }),
          $(".est-texto", root).addEventListener("click", function () {
            evento("est_texto");
          }),
          lib &&
            lib.addEventListener("click", function (e) {
              e.target.closest(".est-lib-grid button") &&
                evento("est_diseno_ind");
            }),
          $(".est-comprar", sum).addEventListener("click", function () {
            evento("est_confirmar");
          }));
      })(),
      (function () {
        var col = $(".col-panel", root),
          colS = $(".col-stage", root),
          sel = $(".est-sel", root);
        if (!col || !sel) return;
        root.classList.add("ux8");
        var st = document.createElement("style");
        ((st.textContent =
          "/* Interfaz v8 \xB7 mesa clara: el color de la tela se juzga mejor sobre neutro. Dos letras (Anton y Manrope), un acento (lima) sobre tinta. */\n#est.ux8 #armador{--tin:#10282d;--fondo:#fff;--fondo2:#fff;--fondo3:#e8edea;--crema:#10282d;--mute:#52676a;--ln:#d5dcd8;background:#eef2ef;color:var(--tin);max-width:none;padding:34px max(24px,calc((100vw - 1240px)/2)) 40px}\n#est.ux8 #armador>.sello{display:none}\n#est.ux8 #armador>h2{color:var(--tin);font-size:clamp(34px,4.4vw,56px);margin:0 0 6px}\n#est.ux8 #armador>h2 em{color:var(--tin);font-family:inherit!important;font-weight:400;text-transform:inherit;transform:none}\n#est.ux8 #armador p,#est.ux8 #armador .lbl{color:var(--tin)}\n#est.ux8 #armador .note,#est.ux8 #armador .lbl small{color:var(--mute)}\n#est.ux8 .arm{grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:28px;margin-top:14px}\n#est.ux8 .col-panel>*:not(.u8):not(.est-saved){display:none!important}\n#est.ux8 .est-cot,#est.ux8 .bar,#est.ux8 .chip-color,#est.ux8 .chip-vista{display:none!important}\n#est.ux8 ::selection{background:#d7ff3a;color:#10282d}\n#est.ux8 #armador button:focus-visible,#est.ux8 #armador input:focus-visible,#est-sum#est-sum button:focus-visible,#est-sum#est-sum select:focus-visible{outline:3px solid #10282d;outline-offset:2px}\n/* prenda */\n#est.ux8 .stage{background:transparent;box-shadow:none;border-radius:20px;overflow:visible}\n#est.ux8 .stage:before{content:\"\";position:absolute;left:18%;right:18%;bottom:1%;height:5%;border-radius:50%;background:radial-gradient(closest-side,rgba(16,40,45,.2),transparent)}\n#est.ux8 .stage.u8-pinta{cursor:pointer}#est.ux8 .stage.u8-pinta .upper-canvas{cursor:pointer!important}\n#est .u8-luz{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}\n#est .u8-luz.ver{animation:u8luz .9s cubic-bezier(.2,.7,.2,1)}\n@keyframes u8luz{0%{opacity:0}25%{opacity:.62}100%{opacity:0}}\n#est .stage.u8-brinca .est-base,#est .stage.u8-brinca .canvas-container{animation:u8br .46s cubic-bezier(.2,.8,.2,1)}\n@keyframes u8br{0%{transform:none}30%{transform:scale(1.035,.965)}62%{transform:scale(.988,1.014)}100%{transform:none}}\n#est.ux8 .girar{background:#fff;color:#10282d;box-shadow:0 2px 10px rgba(16,40,45,.16);width:44px;height:44px}\n#est.ux8 .u7-hist button{background:#fff;color:#10282d;box-shadow:0 2px 10px rgba(16,40,45,.16);width:44px;height:44px}\n#est.ux8 .ux-realbtn{background:#fff;color:#10282d;box-shadow:0 2px 10px rgba(16,40,45,.16);min-height:36px}#est.ux8 .ux-realbtn.on{background:#10282d;color:#d7ff3a}\n#est.ux8 .est-views{display:flex;justify-content:center;gap:4px;margin:10px auto 0;background:#fff;border-radius:16px;padding:4px;width:fit-content;max-width:100%}\n#est.ux8 .est-views button{border:0;border-radius:12px;color:#10282d;padding:7px 14px;font:700 13px/1.2 Manrope,sans-serif;min-height:44px}\n#est.ux8 .est-views button small{color:#52676a;opacity:1!important}\n#est.ux8 .est-views button.on{background:#10282d;color:#fff}#est.ux8 .est-views button.on small,#est.ux8 .est-views button.on.lleno small{color:#d7ff3a}#est.ux8 .est-views button.lleno small{color:#10282d}\n/* panel */\n#est .u8{background:#fff;border-radius:24px;padding:10px 20px 0;color:#10282d;box-shadow:0 10px 34px -18px rgba(16,40,45,.35)}\n#est .u8 [hidden]{display:none!important}\n#est .u8 h3{font:400 24px/1.1 Anton,sans-serif!important;color:#10282d;margin:20px 0 10px!important;letter-spacing:.01em}\n#est .u8-ayuda{font:500 14.5px/1.5 Manrope,sans-serif;color:#52676a!important;margin:0 0 12px;max-width:56ch}\n#est .u8-riel{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;border-bottom:1px solid var(--ln);padding-bottom:8px}\n#est .u8-riel button{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:6px 0;color:#52676a;font:700 13px Manrope,sans-serif;cursor:pointer}\n#est .u8-riel i{position:relative;width:48px;height:40px;border-radius:14px;display:grid;place-items:center;transition:background .2s,transform .25s cubic-bezier(.2,.8,.2,1)}\n#est .u8 svg{width:22px;height:22px;display:block}\n#est .u8-riel em{position:absolute;right:-1px;top:-3px;width:17px;height:17px;border-radius:50%;background:#10282d;color:#d7ff3a;display:grid;place-items:center;transform:scale(0);transition:transform .3s cubic-bezier(.2,.8,.2,1)}#est .u8-riel em svg{width:11px;height:11px;stroke-width:4}\n#est .u8-riel button.ya em{transform:none}\n#est .u8-riel button.on{color:#10282d}#est .u8-riel button.on i{background:#d7ff3a;transform:translateY(-2px)}\n#est .u8-pg{padding-bottom:20px}\n/* men\xFA de prendas */\n#est .u8-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n#est .u8-menu button{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:8px;text-align:left;background:#eef2ef;border:2px solid transparent;border-radius:18px;padding:8px 10px 8px 6px;cursor:pointer;color:#10282d;font-family:Manrope,sans-serif}\n#est .u8-menu canvas{width:92px;height:92px;display:block}\n#est .u8-menu b{display:block;font-weight:800;font-size:15px;line-height:1.2}#est .u8-menu small{display:block;font-size:12.5px;line-height:1.35;color:#52676a;margin:3px 0 4px}#est .u8-menu strong{font:400 22px/1 Anton,sans-serif}\n#est .u8-menu button.on{border-color:#10282d;background:#f6ffd6}\n#est.ux8 .u7-ideas{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:thin}#est.ux8 .u7-ideas button{flex:0 0 124px;background:#eef2ef;color:#10282d}#est.ux8 .u7-ideas button small{color:#52676a}#est.ux8 .u7-ideas button.on,#est.ux8 .u7-ideas button:hover{border-color:#10282d}\n/* partes y paleta */\n#est .u8-partes{display:flex;flex-wrap:wrap;gap:8px}\n#est .u8-partes button{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px 6px 7px;border-radius:999px;border:2px solid var(--ln);background:#fff;color:#10282d;font:700 14px Manrope,sans-serif;cursor:pointer}\n#est .u8-partes i{width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(16,40,45,.22)}\n#est .u8-partes button.on{border-color:#10282d;background:#10282d;color:#fff}#est .u8-partes button.on i{box-shadow:0 0 0 2px #d7ff3a}\n#est .u8-cn{font:600 14.5px Manrope,sans-serif;margin:14px 0 6px!important}#est .u8-cn b{font-weight:800}\n#est .u8-pal{display:grid;grid-template-columns:1fr 1fr;gap:12px 20px}\n#est .u8-pal span{display:block;font:700 12.5px Manrope,sans-serif;color:#52676a;margin-bottom:6px}#est .u8-pal p{display:flex;flex-wrap:wrap;gap:7px;margin:0}\n#est .u8-pal button{width:38px;height:38px;border-radius:12px;border:0;padding:0;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(16,40,45,.2);transition:transform .2s cubic-bezier(.2,.8,.2,1)}\n#est .u8-pal button:hover{transform:scale(1.1)}#est .u8-pal button:active{transform:scale(.9)}#est .u8-pal button.on{outline:3px solid #10282d;outline-offset:2px}\n#est .u8-pal button.jasp{background-image:radial-gradient(rgba(255,255,255,.5) .7px,transparent 1.2px),radial-gradient(rgba(0,0,0,.2) .7px,transparent 1.2px);background-size:4px 4px,5px 3px}\n#est .u8-ch{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:18px}#est .u8-ch h3{margin:0!important}\n#est .u8-dado{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border:0;border-radius:999px;background:#d7ff3a;color:#10282d;font:800 14px Manrope,sans-serif;cursor:pointer}#est .u8-dado svg{transition:transform .5s cubic-bezier(.2,.8,.2,1)}#est .u8-dado:active svg{transform:rotate(180deg) scale(.8)}\n#est .u8-combos{display:flex;gap:8px;overflow-x:auto;padding:10px 2px 8px;scrollbar-width:thin}\n#est .u8-combos button{flex:0 0 104px;background:#eef2ef;border:2px solid transparent;border-radius:16px;padding:6px 4px 9px;cursor:pointer;color:#10282d;font:700 12.5px Manrope,sans-serif}#est .u8-combos button:hover{border-color:#10282d}#est .u8-combos canvas{width:90px;height:90px;display:block;margin:0 auto 4px}\n/* pesta\xF1as, dise\xF1os */\n#est .u8-tabs,#est-sum#est-sum .u8-tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none}\n#est .u8-tabs button,#est-sum#est-sum .u8-tabs button{flex:0 0 auto;min-height:44px;padding:0 15px;border-radius:999px;border:0;background:#eef2ef;color:#10282d;font:700 13.5px Manrope,sans-serif;cursor:pointer;white-space:nowrap}\n#est .u8-tabs button.on,#est-sum#est-sum .u8-tabs button.on{background:#10282d;color:#fff}\n#est .u8-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}\n#est .u8-grid button{position:relative;background:none;border:0;padding:0;text-align:left;cursor:pointer;color:#10282d;font-family:Manrope,sans-serif}\n#est .u8-grid i{position:relative;display:block;aspect-ratio:1;border-radius:16px;background:#eef2ef;overflow:hidden;margin-bottom:6px}#est .u8-grid i.osc{background:#1b2a2d}\n#est .u8-grid s{position:absolute;display:block;background-repeat:no-repeat;text-decoration:none}\n#est .u8-grid i.vt{display:flex;flex-direction:column;align-items:center;justify-content:center;font:400 20px/.98 Anton,sans-serif}#est .u8-grid i.vt.lg{font-size:15px}#est .u8-grid i.vt u{text-decoration:none}\n#est .u8-grid span{display:block;font-weight:700;font-size:12.5px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#est .u8-pr{font:800 13px Manrope,sans-serif;color:#52676a}#est .u8-pr.g{color:#1a6b34}\n#est .u8-grid em,#est .u8-est em{position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:50%;background:#10282d;color:#d7ff3a;display:grid;place-items:center;transition:transform .2s cubic-bezier(.2,.8,.2,1)}#est .u8-grid em svg,#est .u8-est em svg{width:16px;height:16px;stroke-width:3}\n#est .u8-grid button:hover em,#est .u8-est button:hover em{transform:scale(1.14)}#est .u8-grid button:active em{transform:scale(.85)}\n/* texto */\n#est .u8-tx{width:100%;min-height:54px;border:2px solid #10282d;border-radius:16px;background:#fff;color:#10282d;font:700 18px Manrope,sans-serif;padding:0 16px;margin:4px 0 6px;caret-color:#ff5a36}#est .u8-tx::placeholder{color:#5c7073;font-weight:500}\n#est .u8-tx.falta{animation:u8no .4s;border-color:#d13a1a}@keyframes u8no{25%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none}}\n#est .u8-forma{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 12px}\n#est .u8-forma button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px;border:2px solid var(--ln);border-radius:14px;background:#fff;color:#10282d;font:700 12.5px/1.15 Manrope,sans-serif;cursor:pointer;padding:6px 4px}#est .u8-forma button.on{border-color:#10282d;background:#f6ffd6}\n#est .u8-est{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n#est .u8-est button{position:relative;height:88px;border:0;border-radius:16px;background:#eef2ef;color:#10282d;cursor:pointer;padding:10px 40px 26px 14px;text-align:left;overflow:hidden}\n#est .u8-est b{display:block;font-weight:400;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#est .u8-est span{position:absolute;left:14px;bottom:8px;font:700 12.5px Manrope,sans-serif;color:#52676a}\n/* foto */\n#est .u8 .est-subir{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:170px;border:2px dashed #10282d;border-radius:20px;background:#eef2ef;color:#10282d;cursor:pointer;font:500 13px Manrope,sans-serif;text-align:center}#est .u8 .est-subir input{display:none}\n#est .u8 .est-subir b{display:flex;align-items:center;gap:10px;background:#10282d;color:#d7ff3a;border-radius:999px;padding:14px 24px;font:800 16px Manrope,sans-serif}#est .u8 .est-subir small{color:#52676a;font-size:13px}\n#est .u8 .tray button{background:#eef2ef}\n/* vuelo */\n#est .u8-vuela{position:fixed!important;z-index:2147483001;margin:0!important;border-radius:16px;overflow:hidden;pointer-events:none;color:#10282d}\n/* editar lo elegido */\n#est.ux8 .est-sel{margin:12px 0 0;padding:12px 14px 14px;border:2px solid #10282d;border-radius:18px;background:#fff;color:#10282d}\n#est.ux8 .u7-cab{display:flex;align-items:center;gap:10px;margin-bottom:6px}#est.ux8 .u7-cab .u7-n{flex:1;min-width:0;font:800 14px Manrope,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#est.ux8 .u7-cab .est-total{font:400 24px/1 Anton,sans-serif;color:#10282d}#est.ux8 .u7-cab button{min-height:44px;border:0;border-radius:999px;background:#d7ff3a;color:#10282d;font:800 14px Manrope,sans-serif;padding:0 20px;cursor:pointer}\n#est.ux8 .u7-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin-bottom:10px}\n#est.ux8 .u7-tabs button{min-height:44px;border:0;border-radius:12px;background:transparent;color:#52676a;font:800 13px Manrope,sans-serif;cursor:pointer;padding:4px 2px}#est.ux8 .u7-tabs button.on{background:#10282d;color:#fff}#est.ux8 .u7-tabs button[data-t=quitar]{color:#b32d10}\n#est.ux8 .est-sel [data-u7]{display:none!important}\n#est.ux8 .est-sel[data-tab=tamano] [data-u7=tamano]:not([hidden]),#est.ux8 .est-sel[data-tab=lugar] [data-u7=lugar]:not([hidden]),#est.ux8 .est-sel[data-tab=tecnica] [data-u7=tecnica]:not([hidden]),#est.ux8 .est-sel[data-tab=fondo] [data-u7=fondo]:not([hidden]),#est.ux8 .est-sel[data-tab=letra] [data-u7=letra]:not([hidden]),#est.ux8 .est-sel[data-tab=mas] [data-u7=mas]:not([hidden]){display:block!important}\n#est.ux8 .est-sel[data-tab=mas] .tools,#est.ux8 .est-sel[data-tab=tecnica] .est-tec{display:flex!important}#est.ux8 .est-sel[data-tab=mas] .est-txt2:not([hidden]){display:grid!important;margin:0 0 12px}\n#est.ux8 .est-sel .seg button,#est.ux8 .est-sel .tools button,#est.ux8 .est-sel .lib-tabs button,#est.ux8 .est-sel .lnk,#est.ux8 .u7-letras button{border-color:var(--ln);color:#10282d;background:#fff}\n#est.ux8 .est-sel .seg button.on,#est.ux8 .u7-letras button.on{background:#10282d;border-color:#10282d;color:#fff}\n#est.ux8 .est-sel .lib-tabs button{min-height:44px}#est.ux8 .est-sel .lbl b{color:#10282d}\n#est.ux8 .u7-esc{background:#fff;color:#10282d;border-color:#10282d}#est.ux8 .u7-tintas button{border-color:rgba(16,40,45,.25);width:40px;height:40px}#est.ux8 .u7-tintas button.on{outline-color:#10282d}\n#est.ux8 .est-sel input[type=range]{accent-color:#10282d}#est.ux8 .est-sel .aviso,#est.ux8 .est-av2,#est.ux8 .est-av2 b{color:#a8290d}#est.ux8 .bor-no b{color:#a8290d}\n#est.ux8 .est-saved{background:#fff;color:#10282d;border:2px solid #10282d}#est.ux8 .est-saved .note{color:#10282d}#est.ux8 .est-saved .lib-tabs button{color:#10282d;border-color:#10282d}\n#est.ux8 .sello{font:800 14px Manrope,sans-serif!important;border:0;padding:0;transform:none;text-transform:none;letter-spacing:0}\n/* pie */\n#est .u8-gs{display:flex;flex-wrap:wrap;gap:4px 18px;border-top:1px solid var(--ln);padding:8px 0 2px}#est .u8-gs button{background:none;border:0;padding:0;min-height:44px;color:#10282d;font:700 13.5px Manrope,sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer}\n#est .u8 .est-gs-msg:empty{display:none}\n#est .u8-bar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;gap:14px;background:#10282d;color:#fff;margin:6px -20px 0;padding:10px 12px 10px 20px;border-radius:0 0 24px 24px}\n#est .u8-res{flex:1;min-width:0;font-family:Manrope,sans-serif}#est .u8-res b{display:block;font-weight:800;font-size:14.5px;line-height:1.2}#est .u8-res small{font-size:12.5px;color:#c3d3d1}\n#est .u8-ver{display:flex;align-items:center;gap:14px;min-height:52px;padding:0 20px;border:0;border-radius:16px;background:#d7ff3a;color:#10282d;font:800 15.5px Manrope,sans-serif;cursor:pointer}#est .u8-ver b{font:400 25px/1 Anton,sans-serif;font-variant-numeric:tabular-nums}\n/* pedido */\n#est-sum#est-sum .sh{background:#fff;color:#10282d;border-top:0;max-width:600px;scrollbar-width:thin}\n#est-sum#est-sum h3,#est-sum#est-sum .x{color:#10282d}#est-sum#est-sum .n,#est-sum#est-sum .lbl{color:#52676a}#est-sum#est-sum dt{color:#10282d}#est-sum#est-sum dd.g{color:#1a6b34}\n#est-sum#est-sum .tal button{color:#10282d;border-color:#c4cec9;min-width:52px;min-height:46px}#est-sum#est-sum .tal button.on{background:#10282d;border-color:#10282d;color:#fff}\n#est-sum#est-sum .tot{border-top:1px solid #d5dcd8;position:sticky;bottom:-26px;background:#fff;z-index:2;padding-bottom:6px}#est-sum#est-sum .tot b{color:#10282d}\n#est-sum#est-sum .go{box-shadow:none;border-radius:16px;min-height:56px;background:#d7ff3a;color:#10282d}#est-sum#est-sum .back{color:#10282d;border-color:#c4cec9;border-radius:16px}#est-sum#est-sum .msg{color:#a8290d}\n#est-sum#est-sum .u7-nota{background:#f6ffd6;border-color:#c6e34e;color:#10282d}#est-sum#est-sum .u7-nota button{color:#10282d}\n#est-sum#est-sum .u8-of{background:#eef2ef;margin:18px -20px 0;padding:16px 20px 14px}#est-sum#est-sum .u8-of h4{font:400 24px/1.1 Anton,sans-serif;text-transform:uppercase;margin:0;color:#10282d}#est-sum#est-sum .u8-of p{margin:4px 0 8px;font-size:14px;color:#52676a}#est-sum#est-sum .u8-of .u8-tabs button{background:#fff}#est-sum#est-sum .u8-of .u8-tabs button.on{background:#10282d}\n#est-sum#est-sum .u8-ofl{display:flex;gap:10px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:thin}\n#est-sum#est-sum .u8-ofl>div{position:relative;flex:0 0 136px;background:#fff;border-radius:16px;padding:8px 10px 10px;display:flex;flex-direction:column;border:2px solid transparent}#est-sum#est-sum .u8-ofl>div.ya{border-color:#10282d}\n#est-sum#est-sum .u8-ofl img{width:100%;aspect-ratio:1;object-fit:contain;display:block;border-radius:10px;margin-bottom:6px}\n#est-sum#est-sum .u8-ofl span{font:600 12.5px/1.3 Manrope,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}#est-sum#est-sum .u8-ofl b{font:400 20px/1 Anton,sans-serif;margin-top:auto;padding-top:8px}\n#est-sum#est-sum .u8-ofl select{margin-top:6px;width:100%;min-height:36px;border:1px solid #c4cec9;border-radius:10px;background:#fff;color:#10282d;font:600 13px Manrope,sans-serif}\n#est-sum#est-sum .u8-ofl button{position:absolute;right:6px;top:6px;width:44px;height:44px;border-radius:50%;border:0;background:#10282d;color:#d7ff3a;display:grid;place-items:center;cursor:pointer;padding:0}#est-sum#est-sum .u8-ofl .ya button{background:#d7ff3a;color:#10282d}#est-sum#est-sum .u8-ofl svg{width:20px;height:20px;stroke-width:3}\n#est-sum#est-sum dl.u8-dlx:empty{display:none}\n@media(min-width:861px){#est.ux8 .col-stage .stage{width:min(100%,calc(100vh - var(--ux-top,0px) - 96px))}#est-sum#est-sum.on{align-items:center}#est-sum#est-sum .sh{border-radius:24px}}\n#est .u8-sube{display:grid;grid-template-columns:48px 1fr 40px;align-items:center;gap:14px;width:100%;min-height:84px;padding:14px 16px;margin:0 0 20px;border:0;border-radius:20px;background:#d7ff3a;color:#10282d;text-align:left;cursor:pointer;font-family:Manrope,sans-serif;transition:transform .2s cubic-bezier(.2,.8,.2,1)}\n#est .u8-sube>svg{width:44px;height:44px;stroke-width:1.8}#est .u8-sube b{display:block;font:400 24px/1.1 Anton,sans-serif;text-transform:uppercase}#est .u8-sube small{display:block;margin-top:4px;font-size:13.5px;line-height:1.35;color:#10282d}\n#est .u8-sube em{width:40px;height:40px;border-radius:50%;background:#10282d;color:#d7ff3a;display:grid;place-items:center}#est .u8-sube em svg{width:20px;height:20px;stroke-width:3}#est .u8-sube:active{transform:scale(.98)}\n#est .u8-grid.ya8 .u8-ayuda{grid-column:1/-1;margin:0}#est .u8-grid.ya8 a{color:#10282d;text-decoration:none;font-family:Manrope,sans-serif}#est .u8-grid.ya8 img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;margin-bottom:6px}\n#est .u8-grid s{scale:.88;transform-origin:0 0}#est .u8-grid button em{top:auto;bottom:0;right:0;width:36px;height:36px}#est .u8-grid button span,#est .u8-grid button .u8-pr{padding-right:42px}#est .u8-grid button .u8-pr{display:block}\n@media(max-width:1100px) and (min-width:861px){#est .u8-pal{grid-template-columns:1fr}#est .u8-menu{grid-template-columns:1fr}}\n@media(max-width:860px){\n#est.ux8 #armador{padding:20px 0 0!important}#est.ux8 #armador>h2,#est.ux8 #armador>p{padding:0 16px}\n#est.ux8 .arm{grid-template-columns:1fr;gap:0;margin-top:4px}\n#est.ux8 .col-stage{margin:0;padding:2px 12px 8px;background:#eef2ef;box-shadow:none;z-index:6}\n#est.ux8 .col-stage .stage{width:min(100%,38vh);min-width:0}\n#est.ux8 .stage .girar.izq{left:-38px}#est.ux8 .stage .girar.der{right:-38px}#est.ux8 .stage .u7-hist{left:-38px;flex-direction:column}#est.ux8 .stage .ux-realbtn{right:-42px;font-size:0;padding:0;width:44px;height:44px}#est.ux8 .stage .ux-realbtn:before{content:\"\";width:20px;height:20px;margin:auto;display:block;background:currentColor;-webkit-mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z'/%3E%3C/svg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z'/%3E%3C/svg%3E\") center/contain no-repeat}\n#est.ux8 .est-views{display:grid;grid-template-columns:repeat(4,1fr);width:100%;margin-top:4px}#est.ux8 .est-views button{padding:4px 2px;font-size:12px;min-height:44px}#est.ux8 .est-views button small{font-size:11px}\n#est .u8{border-radius:22px 22px 0 0;padding:8px 14px 0}#est .u8-bar{margin:6px -14px 0;border-radius:0;padding:9px 12px calc(9px + env(safe-area-inset-bottom,0px)) 14px}\n#est .u8-pg{padding-bottom:14px}#est .u8 h3{margin-top:14px!important;font-size:22px!important}\n#est .u8-menu{gap:8px}#est .u8-menu button{grid-template-columns:1fr;padding:6px 10px 12px;gap:0}#est .u8-menu canvas{width:104px;height:104px;margin:0 auto}\n#est .u8-partes{flex-wrap:nowrap;overflow-x:auto;margin:0 -14px;padding:2px 14px 6px;scrollbar-width:none}#est .u8-partes button{flex:0 0 auto}\n#est .u8-pal{grid-template-columns:1fr}#est .u8-pal button{width:44px;height:44px}#est .u8-pal p{gap:8px}\n#est .u8-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#est .u8-riel button{font-size:12.5px}\n#est.ux8 .est-sel{margin:0;border:0;border-top:3px solid #10282d;border-radius:20px 20px 0 0;background:#fff;box-shadow:0 -14px 34px -10px rgba(16,40,45,.35)}#est.ux8 .u7-tabs button{font-size:12px}\n#est.ux8.u7-ed .col-panel{padding-bottom:0}#est.ux8.u7-ed .u8{padding-bottom:230px}#est.ux8.u7-ed .u8-bar{display:none}\nhtml.u8-dentro .whatsapp-float{bottom:86px!important}\n}\n@media(prefers-reduced-motion:reduce){#est .u8 *,#est .u8-luz{transition:none!important}#est .u8-luz.ver{animation-duration:.01s}}\n#est.ux8 .est-sel .est-fixcol{background:#10282d;color:#fff;min-height:44px}\n#est.ux8 .est-saved{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px 14px;margin:0 0 12px;border-width:0;border-radius:16px}#est.ux8 .est-saved .note{margin:0;flex:1 1 180px}#est.ux8 .est-saved .lib-tabs{margin:0;flex:0 0 auto}\n#est-sum#est-sum .tot b{font-size:32px}#est-sum#est-sum .tot{padding-top:10px;margin-top:12px}\n/* portada: compacta y plana para llegar r\xE1pido a la prenda */\n#est.ux8 .hero{background:#10282d;padding:30px 20px 34px}#est.ux8 .hero .sello,#est.ux8 .hero .mano{display:none}\n#est.ux8 .hero h1 span{text-shadow:none!important;transform:none}#est.ux8 .hero h1{font-size:clamp(46px,7vw,92px);line-height:1.02}#est.ux8 .hero h1 .l2{font-size:.72em;margin-top:.16em}\n#est.ux8 .hero .btn{box-shadow:none;border-radius:16px}#est.ux8 .hero .regalo{transform:none;box-shadow:none;background:none;padding:0;margin-top:16px;color:#d7ff3a}#est.ux8 .hero .regalo b{font:800 16px Manrope,sans-serif;text-transform:none;color:#d7ff3a}#est.ux8 .hero .regalo span{color:#e8edea;font-size:14.5px}\n@media(max-width:860px){#est.ux8 .hero{padding:22px 18px 24px}}\n/* v37 ejemplos */\n#est.ux7 .u7-ideas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px;overflow:visible}\n#est.ux7 .u7-ideas button{width:auto;min-width:0;flex:none}\n#est.ux7 .u7-ideas button>i{display:block;width:100%;height:auto;aspect-ratio:1;border-radius:18px}\n#est.ux7 .u7-ideas button>span{font-size:14px;font-weight:800;line-height:1.25}\n#est.ux7 .u7-ideas small{display:flex;align-items:center;justify-content:space-between;gap:8px}\n#est .u9-pts{display:inline-flex}#est .u9-pts i{display:block;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(16,40,45,.25);margin-left:-4px}\n/* v39 tinta */\n#est .u7-tl{display:none}\n#est .u7-tn{display:block;font:700 13px/1.3 Manrope,sans-serif;margin:2px 0 8px}\n#est .u7-tls{display:flex;gap:10px;overflow-x:auto;padding:4px 4px 8px;scrollbar-width:none}\n#est .u7-tls button{flex:none;width:44px;height:44px;min-height:0;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(16,40,45,.3);padding:0;cursor:pointer}\n#est .u7-tls button.on{box-shadow:0 0 0 3px #10282d}\n@media (min-width:900px){#est .u7-tls{flex-wrap:wrap;overflow:visible}}\n\n/* v40 \xB7 familias y tallas */\n#est .u8-fam{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#eef2ef;border-radius:999px;padding:4px;margin:12px 0 4px}\n#est .u8-fam button{min-height:44px;border:0;border-radius:999px;background:none;color:#10282d;font:800 15px Manrope,sans-serif;cursor:pointer}\n#est .u8-fam button.on{background:#10282d;color:#fff}#est .u8-fam button:focus-visible{outline:3px solid #ff5a36;outline-offset:2px}\n#est .u8-arm[hidden]{display:none}\n#est-sum#est-sum .est-tallas{display:flex;flex-wrap:wrap;gap:8px}#est-sum#est-sum .est-tallas button{min-width:56px;min-height:48px;line-height:1.1}#est-sum#est-sum .est-tallas button small{display:block;font:700 11px Manrope,sans-serif;opacity:.75;margin-top:2px}\n#est .u8-res{min-width:0}#est .u8-n{display:block;line-height:1.15}\n#est .est-aviso:not(:empty){margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#fdecea;color:#8c1d18;font-weight:700}\n\n/* v41: las partes van por grupos, para que se note que forro, mangas y pu\xF1os se pintan por separado */\n#est .u8-partes{display:grid!important;gap:10px;margin:0!important;padding:0!important;overflow:visible!important}\n#est .est-aviso:not(:empty){background:#f3f7e4;color:#10282d;font-weight:600}\n#est .est-av2 b,#est.u8 .est-av2 b{color:#10282d!important}\n#est .u8-gr{display:grid;grid-template-columns:74px minmax(0,1fr);gap:10px;align-items:center}\n#est .u8-gr>span{font:800 14px Manrope,sans-serif;color:#10282d}\n#est .u8-gr p{display:flex;flex-wrap:wrap;gap:6px;margin:0}\n#est .u8-gr s{text-decoration:none}\n@media(max-width:860px){#est .u8-partes{gap:7px}#est .u8-gr{grid-template-columns:52px minmax(0,1fr);gap:4px}#est .u8-gr:first-child{grid-template-columns:minmax(0,1fr)}#est .u8-gr:first-child>span,#est .u8-gr s{display:none}#est .u8-gr>span{font-size:13px}#est .u8-gr p{flex-wrap:nowrap;gap:5px;overflow-x:auto;scrollbar-width:none}\n  #est .u8-partes button{gap:4px;padding:4px 7px 4px 4px;font-size:12.5px;min-height:42px}#est .u8-partes i{width:18px;height:18px}\n  #est .stage .girar.izq{left:-27px!important}#est .stage .girar.der{right:-27px!important}#est .stage .ux-realbtn{margin-right:11px}#est .stage .u7-hist{margin-left:11px}}\n"),
          document.head.appendChild(st));
        var ev = function (n) {
            window.__estEvento && window.__estEvento(n);
          },
          quieto = window.matchMedia("(prefers-reduced-motion:reduce)").matches,
          I = function (d) {
            return (
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              d +
              "</svg>"
            );
          },
          IC = {
            prenda: I(
              '<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z"/>',
            ),
            color: I(
              '<path d="M19 11 11 3 4 10a2 2 0 0 0 0 3l5 5a2 2 0 0 0 3 0l7-7Z"/><path d="M5 12h13"/><path d="M21 15s-2 2.2-2 3.6a2 2 0 0 0 4 0C23 17.200 21 15 21 15Z" transform="translate(-1 0)"/>',
            ),
            diseno: I(
              '<path d="M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7Z"/>',
            ),
            texto: I('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'),
            foto: I(
              '<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.500"/>',
            ),
            dado: I(
              '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.800"/>',
            ),
            mas: I('<path d="M12 5v14M5 12h14"/>'),
            ok: I('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
          },
          CATS = [
            ["prenda", "Prenda"],
            ["color", "Colores"],
            ["diseno", "Dise\xF1os"],
            ["texto", "Texto"],
            ["foto", "Tu foto"],
          ],
          cat = "prenda",
          W = document.createElement("div");
        ((W.className = "u8"),
          (W.innerHTML =
            '<div class="u8-riel" role="tablist" aria-label="Qu\xE9 quieres cambiar">' +
            CATS.map(function (k) {
              return (
                '<button type="button" role="tab" data-c="' +
                k[0] +
                '"><i>' +
                IC[k[0]] +
                "<em>" +
                IC.ok +
                "</em></i><span>" +
                k[1] +
                "</span></button>"
              );
            }).join("") +
            '</div><div class="u8-sel"></div>' +
            CATS.map(function (k) {
              return (
                '<section class="u8-pg" data-c="' +
                k[0] +
                '" role="tabpanel" aria-label="' +
                k[1] +
                '" hidden></section>'
              );
            }).join("") +
            '<div class="u8-bar"><span class="u8-res"><b class="u8-n"></b><small></small></span><button type="button" class="u8-ver"><span>Ver mi pedido</span><b class="est-total">$20</b></button></div>'),
          col.appendChild(W));
        var pg = function (c) {
          return $(".u8-pg[data-c=" + c + "]", W);
        };
        ($(".u8-sel", W).appendChild(sel), ($(".u8-ver", W).onclick = abrir));
        var coach = $(".ux-coach", root);
        (coach && coach.remove(),
          $$(".u8-riel button", W).forEach(function (b) {
            b.onclick = function () {
              (soltar(), ir(b.dataset.c, !0), ev("est8_" + b.dataset.c));
            };
          }));
        function soltar() {
          canvas.getActiveObject() &&
            (canvas.discardActiveObject(), canvas.requestRenderAll(), panel());
        }
        function ir(c, sube) {
          if (
            ((cat = c),
            $$(".u8-riel button", W).forEach(function (b) {
              var on = b.dataset.c === c;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-selected", on));
            }),
            $$(".u8-pg", W).forEach(function (p) {
              p.hidden = p.dataset.c !== c;
            }),
            stage.classList.toggle("u8-pinta", c === "color"),
            c === "color" &&
              (pintarCombos(),
              !vioF &&
                zonasP().indexOf("forro") >= 0 &&
                S.view === "frente" &&
                ((vioF = !0),
                setTimeout(function () {
                  cat === "color" && destello("forro");
                }, 700))),
            c === "prenda" && tarjetas(),
            c === "diseno" && oscP !== dK() && diseños(),
            sube && innerWidth <= 860)
          ) {
            var y = W.getBoundingClientRect().top,
              t = colS.getBoundingClientRect().bottom;
            y < t - 4 &&
              window.scrollBy({
                top: y - t,
                behavior: quieto ? "auto" : "smooth",
              });
          }
        }
        var FAM8 = [
            ["adultos", "Adultos", "Elige tu base"],
            ["joggers", "Joggers", "Elige la basta"],
            ["ninos", "Ni\xF1os", "Elige la prenda"],
          ],
          famP = "",
          ultP = {};
        pg("prenda").innerHTML =
          '<div class="u8-fam" role="group" aria-label="Para qui\xE9n es">' +
          FAM8.map(function (f) {
            return (
              '<button type="button" data-f="' +
              f[0] +
              '">' +
              f[1] +
              "</button>"
            );
          }).join("") +
          '</div><h3 class="u8-mt"></h3><div class="u8-menu"></div>';
        function deFam(f) {
          return Object.keys(PRENDAS).filter(function (k) {
            return PRENDAS[k].fam === f;
          });
        }
        function elegir(k) {
          (k !== S.prenda &&
            (window.__estSetPrenda && window.__estSetPrenda(k), brinco()),
            partes(),
            tarjetas(),
            marcas());
        }
        $$(".u8-fam button", W).forEach(function (b) {
          b.onclick = function () {
            var f = b.dataset.f;
            if (f !== P().fam) {
              (elegir(ultP[f] || deFam(f)[0]), ev("est8_" + f));
              try {
                var u = new URL(location.href);
                (f === "adultos"
                  ? u.searchParams.delete("para")
                  : u.searchParams.set("para", f),
                  history.replaceState(null, "", u));
              } catch (x) {}
            }
          };
        });
        function menu() {
          ((famP = P().fam),
            $$(".u8-fam button", W).forEach(function (b) {
              var on = b.dataset.f === famP;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-pressed", on));
            }),
            ($(".u8-mt", W).textContent = FAM8.filter(function (f) {
              return f[0] === famP;
            })[0][2]),
            arm8 && (arm8.hidden = famP !== "adultos"),
            ($(".u8-menu", W).innerHTML = deFam(famP)
              .map(function (k) {
                var p = PRENDAS[k];
                return (
                  '<button type="button" data-p="' +
                  k +
                  '"><canvas width="200" height="200"></canvas><span><b>' +
                  p.card +
                  "</b><small>" +
                  p.d +
                  "</small><strong>$" +
                  p.desde +
                  "</strong></span></button>"
                );
              })
              .join("")),
            $$(".u8-menu button", W).forEach(function (b) {
              b.onclick = function () {
                elegir(b.dataset.p);
              };
            }));
        }
        var ideas = $(".u7-ideas", col),
          arm8 = null;
        if (ideas) {
          ((arm8 = document.createElement("div")), (arm8.className = "u8-arm"));
          var hi2 = document.createElement("h3");
          hi2.innerHTML = "O empieza con uno armado";
          var h9 = document.createElement("p");
          ((h9.className = "u8-ayuda"),
            (h9.textContent =
              "De un solo color o con un detalle que lo cambia todo. Toca uno y hazlo tuyo: prenda, tinta y cada parte por separado."),
            arm8.appendChild(hi2),
            arm8.appendChild(h9),
            arm8.appendChild(ideas),
            pg("prenda").appendChild(arm8),
            $$("button", ideas).forEach(function (b) {
              b.addEventListener("click", function () {
                setTimeout(function () {
                  (partes(), marcas());
                }, 700);
              });
            }));
        }
        function tarjetas() {
          (P().fam !== famP && menu(),
            (ultP[famP] = S.prenda),
            $$(".u8-menu button", W).forEach(function (b) {
              var k = b.dataset.p,
                on = k === S.prenda;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-pressed", on));
              var cs = PRENDAS[k].colors || CFG.colors,
                base2 =
                  cs.find(function (q) {
                    return q.name === S.color.name;
                  }) ||
                  cs.find(function (q) {
                    return q.name === "Gris jaspeado";
                  }),
                pr = {};
              (Object.keys(S.partes).forEach(function (z) {
                var q = cs.find(function (x) {
                  return x.name === S.partes[z];
                });
                q && (pr[z] = q);
              }),
                miniEn($("canvas", b), k, base2, pr));
            }));
        }
        function miniEn(cv, k, c, pr) {
          miniVista(k, "frente").then(function (V) {
            if (V) {
              var x = cv.getContext("2d");
              (x.clearRect(0, 0, 200, 200),
                x.drawImage(
                  pintado(V, c, Object.keys(pr).length ? pr : null),
                  0,
                  0,
                ));
            }
          });
        }
        var FAM = [
            [
              "B\xE1sicos",
              [
                "Gris jaspeado",
                "Negro",
                "Blanco",
                "Gris cemento",
                "Gris rat\xF3n",
                "Blanco jaspeado",
                "Beige claro",
                "Azul marino",
              ],
            ],
            [
              "Tierra",
              [
                "Capuchino",
                "Caf\xE9",
                "Arena",
                "Beige oscuro",
                "Mel\xF3n",
                "Ladrillo",
                "Verde militar",
                "Verde oliva",
              ],
            ],
            [
              "Rojos y rosas",
              [
                "Rojo",
                "Vino",
                "Coral",
                "Palo de rosa",
                "Rosa pastel",
                "Rosado",
                "Fucsia",
                "Fucsia ne\xF3n",
                "Magenta",
              ],
            ],
            [
              "Amarillos y naranjas",
              [
                "Amarillo bandera",
                "Amarillo ma\xEDz",
                "Amarillo miel",
                "Amarillo pastel",
                "Papaya",
                "Naranja",
                "Naranja ne\xF3n",
                "Amarillo ne\xF3n",
              ],
            ],
            [
              "Verdes",
              [
                "Verde botella",
                "Verde pino",
                "Verde manzana",
                "Verde perico",
                "Menta",
                "Verde agua",
                "Verde ne\xF3n",
                "Turquesa",
              ],
            ],
            [
              "Azules y morados",
              [
                "Azul rey",
                "\xCDndigo",
                "Azul el\xE9ctrico",
                "Azul cielo",
                "Cardenillo",
                "Celeste",
                "Agua marina",
                "Agua marina jaspeado",
                "Camote",
                "Lila medio",
                "Morado jaspeado",
              ],
            ],
          ],
          COMBOS = [
            [
              "Caf\xE9 y crema",
              {
                cuerpo: "Beige claro",
                capucha: "Caf\xE9",
                forro: "Beige claro",
                mangas: "Beige claro",
                bolsillo: "Beige claro",
                punos: "Caf\xE9",
              },
            ],
            [
              "Forro crema",
              {
                cuerpo: "Gris jaspeado",
                capucha: "Gris jaspeado",
                forro: "Beige claro",
                mangas: "Gris jaspeado",
                bolsillo: "Gris jaspeado",
                punos: "Gris jaspeado",
              },
            ],
            [
              "Un lado y otro",
              {
                cuerpo: "Gris jaspeado",
                capucha: "Gris jaspeado",
                forro: "Negro",
                mangaI: "Negro",
                mangaD: "Beige oscuro",
                bolsillo: "Gris jaspeado",
                punos: "Gris jaspeado",
              },
            ],
            [
              "Marino y crema",
              {
                cuerpo: "Beige claro",
                capucha: "Azul marino",
                forro: "Beige claro",
                mangas: "Azul marino",
                bolsillo: "Beige claro",
                punos: "Azul marino",
              },
            ],
            [
              "Cereza",
              {
                cuerpo: "Vino",
                capucha: "Rosa pastel",
                mangas: "Vino",
                bolsillo: "Vino",
                punos: "Vino",
              },
            ],
            [
              "Grafito",
              {
                cuerpo: "Negro",
                capucha: "Negro",
                mangas: "Gris rat\xF3n",
                bolsillo: "Negro",
                punos: "Negro",
              },
            ],
            [
              "Capuchino",
              {
                cuerpo: "Caf\xE9",
                capucha: "Capuchino",
                mangas: "Caf\xE9",
                bolsillo: "Caf\xE9",
                punos: "Caf\xE9",
              },
            ],
            [
              "Bosque",
              {
                cuerpo: "Beige claro",
                capucha: "Verde botella",
                forro: "Beige oscuro",
                mangas: "Verde botella",
                bolsillo: "Beige claro",
                punos: "Verde botella",
              },
            ],
            [
              "Cielo",
              {
                cuerpo: "Agua marina jaspeado",
                capucha: "\xCDndigo",
                mangas: "Agua marina jaspeado",
                bolsillo: "Agua marina jaspeado",
                punos: "\xCDndigo",
              },
            ],
            [
              "Vino y crema",
              {
                cuerpo: "Beige claro",
                capucha: "Beige claro",
                mangas: "Vino",
                bolsillo: "Beige claro",
                punos: "Vino",
              },
            ],
            [
              "Gris de siempre",
              {
                cuerpo: "Gris jaspeado",
                capucha: "Negro",
                mangas: "Gris jaspeado",
                bolsillo: "Gris jaspeado",
                punos: "Gris jaspeado",
              },
            ],
            [
              "Arena",
              {
                cuerpo: "Capuchino",
                capucha: "Beige claro",
                mangas: "Capuchino",
                bolsillo: "Beige claro",
                punos: "Capuchino",
              },
            ],
          ],
          parte = "todo",
          pincel = null,
          vioF = !1;
        pg("color").innerHTML =
          '<h3>Toca una parte y p\xEDntala</h3><p class="u8-ayuda">Elige una parte y un color. El lado izquierdo y el derecho pueden ser distintos.</p><div class="u8-partes" role="group" aria-label="Parte de la prenda"></div><p class="u8-cn" role="status"></p><div class="u8-pal"></div><div class="u8-ch"><h3>Combinaciones listas</h3><button type="button" class="u8-dado">' +
          IC.dado +
          ' Sorpr\xE9ndeme</button></div><div class="u8-combos"></div>';
        function zs(z) {
          return LADOS[z] || [z];
        }
        function listaP() {
          return ["todo"].concat(zonasP(), Object.keys(LADOS));
        }
        function cDe(z) {
          return z === "todo" || z === "cuerpo" ? S.color : colorDe(zs(z)[0]);
        }
        function igual(z) {
          return z === "todo"
            ? !partesR()
            : zs(z).every(function (k) {
                return cDe(k).name === cDe(zs(z)[0]).name;
              });
        }
        function partes() {
          var ps = listaP(),
            h = zonasP();
          (ps.indexOf(parte) < 0 ||
            !zs(parte).every(function (k) {
              return k === "todo" || h.indexOf(k) >= 0;
            })) &&
            (parte = "todo");
          var ficha = function (z, t) {
              var cs = (z === "todo" ? h : zs(z))
                .map(function (k) {
                  return cDe(k).hex;
                })
                .filter(function (x, i, a) {
                  return a.indexOf(x) === i;
                });
              return (
                '<button type="button" data-z="' +
                z +
                '"' +
                (z === parte
                  ? ' class="on" aria-pressed="true"'
                  : ' aria-pressed="false"') +
                ' aria-label="' +
                (z === "todo" ? "Toda la prenda" : ZN[z]) +
                '"><i style="background:' +
                (cs.length > 1
                  ? "conic-gradient(" +
                    cs
                      .map(function (q, i) {
                        return (
                          q +
                          " " +
                          (i * 100) / cs.length +
                          "% " +
                          ((i + 1) * 100) / cs.length +
                          "%"
                        );
                      })
                      .join() +
                    ")"
                  : cs[0]) +
                '"></i>' +
                t +
                "</button>"
              );
            },
            fila = function (n, l) {
              return (
                (l = l.filter(function (q) {
                  return zs(q[0]).every(function (k) {
                    return k === "todo" || h.indexOf(k) >= 0;
                  });
                })),
                l.length
                  ? '<div class="u8-gr"><span>' +
                    n +
                    "</span><p>" +
                    l
                      .map(function (q) {
                        return ficha(q[0], q[1]);
                      })
                      .join("") +
                    "</p></div>"
                  : ""
              );
            };
          (($(".u8-partes", W).innerHTML =
            fila("Prenda", [
              ["todo", "Toda"],
              ["cuerpo", ZN.cuerpo],
              ["bolsillo", ZN.bolsillo],
              ["cuello", "Cuello"],
              ["pretina", "Pretina"],
              ["cintura", "Cintura"],
            ]) +
            fila("Capucha", [
              ["capuchas", "Toda"],
              ["capucha", "Por fuera"],
              ["forro", "Forro<s> de adentro</s>"],
            ]) +
            fila("Mangas", [
              ["mangas", "Las dos"],
              ["mangaI", "Izquierda"],
              ["mangaD", "Derecha"],
            ]) +
            fila("Pu\xF1os", [
              ["punos", "Los dos"],
              ["punoI", "Izquierdo"],
              ["punoD", "Derecho"],
            ])),
            $$(".u8-partes button", W).forEach(function (b) {
              b.onclick = function () {
                ((parte = b.dataset.z), partes(), destello(parte));
              };
            }));
          var act = cDe(parte),
            uno = igual(parte);
          (($(".u8-cn", W).innerHTML =
            (parte === "todo" ? "Toda la prenda" : ZN[parte]) +
            ": <b>" +
            (uno ? esc(act.name) : "combinada") +
            "</b>"),
            $$(".u8-pal button", W).forEach(function (b) {
              var on = uno && b.dataset.n === act.name;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-pressed", on));
            }));
        }
        var palP = "";
        function paleta() {
          var cs = coloresP(),
            k = cs.length + S.prenda;
          if (k !== palP) {
            palP = k;
            var usados = {},
              gr = FAM.map(function (f) {
                return [
                  f[0],
                  f[1]
                    .map(function (n) {
                      return (
                        (usados[n] = 1),
                        cs.find(function (q) {
                          return q.name === n;
                        })
                      );
                    })
                    .filter(Boolean),
                ];
              }),
              resto = cs.filter(function (q) {
                return !usados[q.name];
              });
            (resto.length && gr.push(["M\xE1s", resto]),
              ($(".u8-pal", W).innerHTML = gr
                .filter(function (g) {
                  return g[1].length;
                })
                .map(function (g) {
                  return (
                    "<div><span>" +
                    g[0] +
                    "</span><p>" +
                    g[1]
                      .map(function (q) {
                        return (
                          '<button type="button" data-n="' +
                          esc(q.name) +
                          '" title="' +
                          esc(q.name) +
                          '" aria-label="' +
                          esc(q.name) +
                          '" style="background-color:' +
                          q.hex +
                          '"' +
                          (q.jasp ? ' class="jasp"' : "") +
                          "></button>"
                        );
                      })
                      .join("") +
                    "</p></div>"
                  );
                })
                .join("")),
              $$(".u8-pal button", W).forEach(function (b) {
                b.onclick = function () {
                  ((pincel = coloresP().find(function (q) {
                    return q.name === b.dataset.n;
                  })),
                    pinta(parte, pincel));
                };
              }));
          }
        }
        function visible(z) {
          return (
            z === "todo" ||
            z === "cuerpo" ||
            zs(z).every(function (k) {
              return zonasV(S.prenda, S.view).some(function (q) {
                return q[0] === k;
              });
            })
          );
        }
        function limpia() {
          (S.partes.forro &&
            S.partes.forro === (S.partes.capucha || S.color.name) &&
            delete S.partes.forro,
            Object.keys(S.partes).forEach(function (k) {
              S.partes[k] === S.color.name &&
                (k !== "forro" || !S.partes.capucha) &&
                delete S.partes[k];
            }));
        }
        function pinta(z, c, pt) {
          if (c) {
            if (!visible(z)) {
              cargarVista("frente").then(function () {
                (mostrarVista("frente", 1), pinta(z, c, pt));
              });
              return;
            }
            (z === "todo"
              ? ((S.partes = {}), (S.color = c))
              : z === "cuerpo"
                ? (zonasP().forEach(function (k) {
                    k !== "cuerpo" &&
                      !S.partes[k] &&
                      (S.partes[k] = colorDe(k).name);
                  }),
                  (S.color = c))
                : (z === "capucha" &&
                    zonasP().indexOf("forro") >= 0 &&
                    (S.partes.forro = colorDe("forro").name),
                  zs(z).forEach(function (k) {
                    S.partes[k] = c.name;
                  })),
              limpia(),
              aplicar(pt || centroZ(z)),
              ev(z === "todo" ? "est8_color" : "est8_color_parte"));
          }
        }
        function aplicar(pt) {
          (quieto ||
            (S.anim = function (nuevo) {
              var id = (S.dib = (S.dib || 0) + 1),
                antes = document.createElement("canvas");
              ((antes.width = antes.height = BN),
                antes.getContext("2d").drawImage(base, 0, 0));
              var t0 = performance.now(),
                D = 620;
              (function paso(t) {
                if (S.dib === id) {
                  var k = Math.min(1, Math.max(0, (t - t0) / D)),
                    r = (1 - Math.pow(1 - k, 3)) * BN * 1.35;
                  (bctx.clearRect(0, 0, BN, BN),
                    bctx.drawImage(antes, 0, 0),
                    bctx.save(),
                    bctx.beginPath(),
                    bctx.arc(pt[0], pt[1], Math.max(1, r), 0, 7),
                    bctx.clip(),
                    bctx.clearRect(0, 0, BN, BN),
                    bctx.drawImage(nuevo, 0, 0),
                    bctx.restore(),
                    k < 1
                      ? requestAnimationFrame(paso)
                      : (bctx.clearRect(0, 0, BN, BN),
                        bctx.drawImage(nuevo, 0, 0)));
                }
              })(t0);
            }),
            setColor(S.color),
            partes(),
            marcas());
        }
        function centroZ(z) {
          var l = zonasV(S.prenda, S.view).filter(function (q) {
            return q[0] === zs(z)[0];
          })[0];
          if (!l) return [BN / 2, BN / 2];
          for (
            var x = 0, y = 0, n = l[1].length / 2, i = 0;
            i < l[1].length;
            i += 2
          )
            ((x += l[1][i]), (y += l[1][i + 1]));
          return [
            Math.min(BN, Math.max(0, x / n)),
            Math.min(BN, Math.max(0, y / n)),
          ];
        }
        function zonaEn(x, y) {
          var V = VD[S.prenda + "|" + S.view];
          if (
            !V ||
            !V.A ||
            x < 0 ||
            y < 0 ||
            x >= BN ||
            y >= BN ||
            V.A[(y | 0) * BN + (x | 0)] < 60
          )
            return null;
          var z = "cuerpo";
          return (
            bctx.save(),
            bctx.setTransform(1, 0, 0, 1, 0, 0),
            V.z.forEach(function (q) {
              (trazoZona(bctx, q[1], BN / 1e3),
                bctx.isPointInPath(x, y) && (z = q[0]));
            }),
            bctx.restore(),
            z
          );
        }
        var luz = document.createElement("canvas");
        ((luz.width = luz.height = 500),
          (luz.className = "u8-luz"),
          luz.setAttribute("aria-hidden", "true"),
          base.parentNode.insertBefore(luz, base.nextSibling));
        function destello(z) {
          if (!visible(z)) {
            (loadView("frente", 1),
              setTimeout(function () {
                destello(z);
              }, 420));
            return;
          }
          var x = luz.getContext("2d");
          if (
            ((x.globalCompositeOperation = "source-over"),
            x.clearRect(0, 0, 500, 500),
            (x.fillStyle = "#d7ff3a"),
            z === "todo" || z === "cuerpo")
          )
            (x.fillRect(0, 0, 500, 500),
              z === "cuerpo" &&
                ((x.globalCompositeOperation = "destination-out"),
                zonasV(S.prenda, S.view).forEach(function (q) {
                  q[0] !== "cuerpo" && (trazoZona(x, q[1], 0.5), x.fill());
                })));
          else {
            var ya = !1;
            zonasV(S.prenda, S.view).forEach(function (q) {
              ((x.globalCompositeOperation =
                zs(z).indexOf(q[0]) >= 0 ? "source-over" : "destination-out"),
                trazoZona(x, q[1], 0.5),
                x.fill());
            });
          }
          ((x.globalCompositeOperation = "destination-in"),
            x.drawImage(base, 0, 0, 500, 500),
            luz.classList.remove("ver"),
            luz.offsetWidth,
            luz.classList.add("ver"));
        }
        var ab = null;
        (canvas.on("mouse:down", function (e) {
          ab = e.target ? null : canvas.getPointer(e.e);
        }),
          canvas.on("mouse:up", function (e) {
            if (!(!ab || cat !== "color" || e.target)) {
              var p = canvas.getPointer(e.e);
              if (Math.hypot(p.x - ab.x, p.y - ab.y) > 10) {
                ab = null;
                return;
              }
              ab = null;
              var k = BN / SIZE,
                z = zonaEn(p.x * k, p.y * k);
              z &&
                ((parte = z),
                pincel &&
                coloresP().some(function (q) {
                  return q.name === pincel.name;
                }) &&
                cDe(z).name !== pincel.name
                  ? pinta(z, pincel, [p.x * k, p.y * k])
                  : (partes(), destello(z)));
            }
          }));
        function deCombo(m) {
          var r = {};
          return (
            zonasP().forEach(function (z) {
              r[z] =
                m[z] ||
                m[
                  {
                    cuello: "capucha",
                    pretina: "capucha",
                    forro: "capucha",
                    mangaI: "mangas",
                    mangaD: "mangas",
                    punoI: "punos",
                    punoD: "punos",
                    cintura: "punos",
                  }[z]
                ] ||
                m.cuerpo;
            }),
            r
          );
        }
        function combosOk() {
          var cs = coloresP();
          return COMBOS.filter(function (k) {
            var r = deCombo(k[1]);
            return (
              Object.keys(r).every(function (z) {
                return cs.some(function (q) {
                  return q.name === r[z];
                });
              }) &&
              Object.keys(r).some(function (z) {
                return r[z] !== r.cuerpo;
              })
            );
          });
        }
        function ponerCombo(m) {
          var r = deCombo(m),
            cs = coloresP();
          ((S.color = cs.find(function (q) {
            return q.name === r.cuerpo;
          })),
            (S.partes = {}),
            Object.keys(r).forEach(function (z) {
              z !== "cuerpo" && (S.partes[z] = r[z]);
            }),
            limpia(),
            (parte = "todo"),
            aplicar([BN / 2, BN * 0.1]));
        }
        var comboP = "";
        function pintarCombos() {
          if ((paleta(), partes(), comboP !== S.prenda)) {
            comboP = S.prenda;
            var l = combosOk(),
              w = $(".u8-combos", W);
            ((w.innerHTML = l
              .map(function (k, i) {
                return (
                  '<button type="button" data-i="' +
                  i +
                  '"><canvas width="200" height="200"></canvas><span>' +
                  k[0] +
                  "</span></button>"
                );
              })
              .join("")),
              $$("button", w).forEach(function (b) {
                var k = l[+b.dataset.i],
                  r = deCombo(k[1]),
                  cs = coloresP(),
                  pr = {},
                  f = function (n) {
                    return cs.find(function (q) {
                      return q.name === n;
                    });
                  };
                (Object.keys(r).forEach(function (z) {
                  z !== "cuerpo" && (pr[z] = f(r[z]));
                }),
                  miniEn($("canvas", b), S.prenda, f(r.cuerpo), pr),
                  (b.onclick = function () {
                    (ponerCombo(k[1]), ev("est8_combo"));
                  }));
              }));
          }
        }
        var ultD = -1;
        $(".u8-dado", W).onclick = function () {
          var l = combosOk(),
            i;
          do i = (Math.random() * l.length) | 0;
          while (l.length > 1 && i === ultD);
          ((ultD = i), ponerCombo(l[i][1]), brinco(), ev("est8_dado"));
        };
        var PAL = [
            "SALVAJE",
            "AMOR",
            "FAMILIA",
            "MAM\xC1",
            "LIBRE",
            "SUERTE",
            "FE",
          ],
          dt = 0;
        ((pg("diseno").innerHTML =
          '<button type="button" class="u8-sube">' +
          IC.foto +
          "<span><b>Sube tu imagen</b><small>Tu foto, tu logo o un dibujo. Le quitamos el fondo.</small></span><em>" +
          IC.mas +
          '</em></button><h3>O elige uno de IND</h3><div class="u8-tabs" role="group" aria-label="Tipo de dise\xF1o"></div><div class="u8-grid"></div>'),
          ($(".u8-sube", W).onclick = function () {
            var f = $(".est-subir input", root);
            (f && f.click(), ev("est8_sube"));
          }));
        var YA = [
            ["Snoopy Clubs", "snoopy-clubs", "ind-kith-r752-espalda.jpg"],
            ["Snoopy Racing", "snoopy-racing", "ind-kith-r776-espalda.jpg"],
            ["Todo Snoopy", "snoopy", "ind-kith-r750-espalda.jpg"],
            ["Escandalosos", "escandalosos", "ind-kith-r767-espalda.jpg"],
            ["Mafalda", "mafalda", "ind-kith-r305-frente.jpg"],
          ],
          TD = LIB.map(function (g, i) {
            return { t: g.t, i: i, x: g.x };
          }).filter(function (g) {
            return !g.x;
          });
        TD.push({ t: "Verticales", v: 1 });
        var oscP = null;
        function dK() {
          return esOsc() + P().tipo + S.prenda;
        }
        function GM() {
          return grandeCm();
        }
        function grande() {
          return esJog()
            ? null
            : (S.view === "espalda"
                ? canvas.getObjects()
                : S.states.espalda || []
              ).filter(function (o) {
                return /^D(EPI|TIN)/.test(o.lib || "");
              })[0];
        }
        function precioD(cm) {
          if (
            cm > 29 &&
            !calcular().lista.some(function (t) {
              return t.gratis;
            })
          )
            return (
              "+$" +
              (EST.find(function (e) {
                return cm <= e[0];
              })[1] -
                4)
            );
          var g = calcular().lista.some(function (t) {
            return t.gratis;
          });
          return g
            ? "+$" +
                EST.find(function (e) {
                  return cm <= e[0];
                })[1]
            : "";
        }
        var precioD0 = precioD;
        precioD = function (cm) {
          return cm === GM() && grande() ? "Cambiar" : precioD0(cm);
        };
        function esOsc() {
          var q = rgb(S.color.hex);
          return 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2] < 0.45;
        }
        function pon42(q) {
          var g = grande();
          (g && (canvas.discardActiveObject(), canvas.remove(g)),
            libPoner(q.i, q.k));
        }
        function diseños() {
          (($(".u8-pg[data-c=diseno] .u8-tabs", W).innerHTML = TD.map(
            function (t, i) {
              return (
                '<button type="button" data-i="' +
                i +
                '"' +
                (i === dt
                  ? ' class="on" aria-pressed="true"'
                  : ' aria-pressed="false"') +
                ">" +
                esc(t.t) +
                "</button>"
              );
            },
          ).join("")),
            $$(".u8-pg[data-c=diseno] .u8-tabs button", W).forEach(
              function (b) {
                b.onclick = function () {
                  ((dt = +b.dataset.i), diseños());
                };
              },
            ));
          var osc = esOsc(),
            gr = $(".u8-grid", W);
          if (
            (gr.classList.toggle("ya8", !!TD[dt].ya), (oscP = dK()), TD[dt].ya)
          ) {
            gr.innerHTML =
              '<p class="u8-ayuda">Estas prendas ya vienen con su dise\xF1o. Se abren en otra pesta\xF1a y lo que armaste aqu\xED no se pierde.</p>' +
              YA.map(function (y) {
                return (
                  '<a href="' +
                  location.origin +
                  "/collections/" +
                  y[1] +
                  '" target="_blank" rel="noopener"><img src="https://cdn.shopify.com/s/files/1/0583/5522/0613/files/' +
                  y[2] +
                  '?width=360" alt="" loading="lazy"><span>' +
                  y[0] +
                  '</span><b class="u8-pr">Ver prendas</b></a>'
                );
              }).join("");
            return;
          }
          var va = function (g, d) {
              if (!d.o) return !0;
              var b = d.id.replace(/N$/, ""),
                par = g.d.some(function (q) {
                  return q.id !== d.id && q.id.replace(/N$/, "") === b;
                });
              return !par || (d.o === 2) !== osc;
            },
            L = [];
          (TD[dt].v &&
            PAL.forEach(function (p) {
              L.push({ w: p });
            }),
            LIB.forEach(function (g, i) {
              g.x ||
                (!TD[dt].v && i !== TD[dt].i) ||
                g.d.forEach(function (d, k) {
                  !d.x &&
                    va(g, d) &&
                    (!TD[dt].v || (d.r[3] / d.r[2] > 1.36 && d.r[3] > 560)) &&
                    L.push({ g: g, i: i, k: k, d: d });
                });
            }),
            ($(".u8-grid", W).innerHTML = L.map(function (q, n) {
              return (
                '<button type="button" data-n="' +
                n +
                '" aria-label="Agregar ' +
                esc(q.w ? q.w + " en vertical" : q.d.n) +
                '">' +
                (q.w
                  ? '<i class="vt' +
                    (q.w.length > 6 ? " lg" : "") +
                    '">' +
                    q.w
                      .split("")
                      .map(function (x) {
                        return "<u>" + x + "</u>";
                      })
                      .join("") +
                    "</i>"
                  : "<i" +
                    (q.d.o === 1 || (osc && q.d.o !== 2)
                      ? ' class="osc"'
                      : "") +
                    '><s style="' +
                    libMini(q.g.img, q.d.r) +
                    '"></s></i>') +
                "<span>" +
                esc(
                  q.w
                    ? "Letras " + q.w.charAt(0) + q.w.slice(1).toLowerCase()
                    : q.d.n,
                ) +
                '</span><b class="u8-pr"' +
                (q.d && grandeOk(q.d) ? ' data-cm="g"' : "") +
                ">" +
                precioD(q.d && grandeOk(q.d) ? GM() : defCm()) +
                "</b><em>" +
                IC.mas +
                "</em></button>"
              );
            }).join("")),
            $$(".u8-grid button", W).forEach(function (b) {
              b.onclick = function () {
                var q = L[+b.dataset.n];
                (volar(b),
                  b.classList.add("ya"),
                  q.w
                    ? ponerTexto(q.w, "Anton", "apilado")
                    : libPoner(q.i, q.k),
                  ev("est_diseno_ind"));
              };
            }));
        }
        var EST8 = [
            ["Fuerte", "Anton"],
            ["Cl\xE1sica", "Bebas Neue"],
            ["Gruesa", "Archivo Black"],
            ["Cursiva", "Pacifico"],
            ["A mano", "Caveat"],
            ["Carta", "Dancing Script"],
            ["Elegante", "DM Serif Display"],
            ["Marcador", "Permanent Marker"],
            ["C\xF3mic", "Bangers"],
            ["M\xE1quina", "Special Elite"],
            ["Vaquera", "Rye"],
            ["Futuro", "Audiowide"],
            ["Ne\xF3n", "Monoton"],
            ["Videojuego", "Press Start 2P"],
          ],
          FR8 = [
            "MAM\xC1 DE ",
            "TEAM ",
            "EST. 2026",
            "DIOS ES BUENO",
            "TE AMO M\xC1S",
            "NO MOLESTAR",
            "LA MEJOR T\xCDA",
            "CLASE 2027",
          ],
          FO = [
            ["normal", "Recto", '<path d="M4 12h16"/>'],
            [
              "apilado",
              "Vertical",
              '<path d="M12 4v3M12 10.500v3M12 17v3" stroke-width="3"/>',
            ],
            ["lado", "De lado", '<path d="M12 20V4m-4 4 4-4 4 4"/>'],
            ["arco", "En arco", '<path d="M4 16a8 8 0 0 1 16 0"/>'],
          ],
          forma = "normal";
        pg("texto").innerHTML =
          '<h3>Escribe algo tuyo</h3><input class="u8-tx" type="text" maxlength="60" autocomplete="off" placeholder="Tu nombre, una frase, una fecha" aria-label="Escribe tu texto"><div class="u8-tabs u8-fr">' +
          FR8.map(function (f) {
            return '<button type="button">' + f + "</button>";
          }).join("") +
          '</div><div class="u8-forma" role="group" aria-label="C\xF3mo va el texto">' +
          FO.map(function (f) {
            return (
              '<button type="button" data-f="' +
              f[0] +
              '">' +
              I(f[2]) +
              f[1] +
              "</button>"
            );
          }).join("") +
          '</div><p class="u8-ayuda">Toca el estilo que te guste y aparece en tu prenda.</p><div class="u8-est">' +
          EST8.map(function (e) {
            return (
              '<button type="button" data-f="' +
              e[1] +
              '"><b style="font-family:\'' +
              e[1] +
              "'\"></b><span>" +
              e[0] +
              "</span><em>" +
              IC.mas +
              "</em></button>"
            );
          }).join("") +
          "</div>";
        var tx = $(".u8-tx", W);
        function muestras() {
          var t = tx.value.trim() || "Tu texto";
          ($$(".u8-est b", W).forEach(function (b) {
            ((b.textContent = t),
              (b.style.fontSize =
                Math.max(14, Math.min(30, 30 - (t.length - 8) * 0.9)) + "px"));
          }),
            $$(".u8-forma button", W).forEach(function (b) {
              var on = b.dataset.f === forma;
              (b.classList.toggle("on", on),
                b.setAttribute("aria-pressed", on));
            }));
        }
        (tx.addEventListener("input", muestras),
          $$(".u8-fr button", W).forEach(function (b) {
            b.onclick = function () {
              ((tx.value = b.textContent),
                muestras(),
                / $/.test(tx.value) &&
                  (tx.focus(), tx.setSelectionRange(99, 99)));
            };
          }),
          $$(".u8-forma button", W).forEach(function (b) {
            b.onclick = function () {
              ((forma = b.dataset.f), muestras());
            };
          }),
          $$(".u8-est button", W).forEach(function (b) {
            b.onclick = function () {
              var t = tx.value.trim();
              if (!t) {
                (tx.focus(),
                  tx.classList.remove("falta"),
                  tx.offsetWidth,
                  tx.classList.add("falta"),
                  (tx.placeholder = "Primero escribe tu texto aqu\xED"));
                return;
              }
              (volar(b), ponerTexto(t, b.dataset.f, forma), ev("est_texto"));
            };
          }));
        function ponerTexto(t, f, como) {
          (document.fonts
            ? document.fonts.load('64px "' + f + '"', t).catch(function () {})
            : Promise.resolve()
          ).then(function () {
            var q = rgb(colorVista().hex),
              ap = como === "apilado",
              o = new fabric.IText(ap ? apilar(t) : t, {
                fontFamily: f,
                fontSize: 64,
                lineHeight: ap ? 0.92 : 1.16,
                textAlign: "center",
                fill:
                  0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2] > 0.6
                    ? "#111111"
                    : "#ffffff",
              });
            ((o.nombre = "Texto"),
              ap && (o.apil = !0),
              (o._lf = f),
              como === "arco" &&
                window.__estCurvar &&
                window.__estCurvar(o, 45),
              como === "lado" && (o.angle = -90),
              colocar(o, "estampado"));
            var par = ap || como === "lado",
              mx = Math.min(
                maxV(S.view),
                S.view === "espalda" ? 30 : 26,
                par ? 22 : 18,
              );
            if (
              (par ||
                (mx = Math.min(
                  mx,
                  esJog() || (P().cierre && S.view === "frente") ? defCm() : mx,
                )),
              escala(o, mx),
              ap || como === "lado")
            ) {
              var A = vistasP()[S.view].area;
              o.set({
                top:
                  ((A[1] + A[3]) / 2) * SIZE -
                  (S.view === "frente" &&
                  P().bolsillo &&
                  !P().cierre &&
                  P().fam === "adultos" &&
                  S.prenda === "hoodie"
                    ? 0.065 * SIZE
                    : 0),
              });
            }
            (o.setCoords(),
              canvas.requestRenderAll(),
              saveView(),
              panel(),
              resumen());
          });
        }
        var pos = $(".est-pos", sel);
        if (pos) {
          var or = document.createElement("div");
          ((or.className = "u8-forma u8-or"),
            or.setAttribute("role", "group"),
            or.setAttribute("aria-label", "Direcci\xF3n"),
            (or.innerHTML = [
              ["0", "Recto", '<path d="M4 12h16"/>'],
              ["-90", "De lado, sube", '<path d="M12 20V4m-4 4 4-4 4 4"/>'],
              ["90", "De lado, baja", '<path d="M12 4v16m-4-4 4 4 4-4"/>'],
              [
                "ap",
                "Letra bajo letra",
                '<path d="M12 4v3M12 10.500v3M12 17v3" stroke-width="3"/>',
              ],
            ]
              .map(function (f) {
                return (
                  '<button type="button" data-a="' +
                  f[0] +
                  '">' +
                  I(f[2]) +
                  f[1] +
                  "</button>"
                );
              })
              .join("")),
            pos.insertBefore(or, pos.firstChild),
            $$("button", or).forEach(function (b) {
              b.onclick = function () {
                var o = canvas.getActiveObject();
                if (o) {
                  var a = b.dataset.a,
                    cm = cmOf(o);
                  if (o.type === "i-text") {
                    var t = txtDe(o);
                    (o.curva &&
                      window.__estCurvar &&
                      a === "ap" &&
                      window.__estCurvar(o, 0),
                      (o.apil = a === "ap"),
                      o.set({
                        text: a === "ap" ? apilar(t) : t,
                        lineHeight: a === "ap" ? 0.92 : 1.16,
                      }),
                      o.curva && window.__estCurvar
                        ? window.__estCurvar(o, o.curva)
                        : o.initDimensions());
                  }
                  o.rotate(a === "ap" ? 0 : +a);
                  var s = (cm * pxPorCm()) / Math.max(o.width, o.height);
                  (o.set({ scaleX: s, scaleY: s }),
                    o.setCoords(),
                    canvas.requestRenderAll(),
                    saveView(),
                    panel(),
                    resumen());
                }
              };
            }));
        }
        var sub = $(".est-subir", col),
          tr = $(".est-traywrap", col);
        ((pg("foto").innerHTML =
          '<h3>Ponle tu foto o tu logo</h3><p class="u8-ayuda">Tu mascota, tu pareja, el logo de tu negocio. Le quitamos el fondo solos y si es peque\xF1a la mejoramos nosotros.</p>'),
          sub &&
            (pg("foto").appendChild(sub),
            ($("b", sub).innerHTML = IC.foto + "Elegir una imagen"),
            ($("small", sub).textContent = "PNG, JPG o WEBP, hasta 15 MB")),
          tr && pg("foto").appendChild(tr));
        function brinco() {
          quieto ||
            (stage.classList.remove("u8-brinca"),
            stage.offsetWidth,
            stage.classList.add("u8-brinca"));
        }
        function volar(b) {
          if (!(quieto || !b.animate)) {
            var a = ($("i", b) || $("b", b)).getBoundingClientRect(),
              z = stage.getBoundingClientRect(),
              g = ($("i", b) || $("b", b)).cloneNode(!0);
            ((g.className += " u8-vuela"),
              (g.style.cssText +=
                ";left:" +
                a.left +
                "px;top:" +
                a.top +
                "px;width:" +
                a.width +
                "px;height:" +
                a.height +
                "px"),
              root.appendChild(g),
              (g.animate(
                [
                  { transform: "none", opacity: 1 },
                  {
                    transform:
                      "translate(" +
                      (z.left + z.width / 2 - a.left - a.width / 2) +
                      "px," +
                      (z.top + z.height * 0.42 - a.top - a.height / 2) +
                      "px) scale(.45)",
                    opacity: 0.2,
                  },
                ],
                { duration: 380, easing: "cubic-bezier(.3,0,.2,1)" },
              ).onfinish = function () {
                (g.remove(), brinco());
              }),
              setTimeout(function () {
                g.remove();
              }, 700));
          }
        }
        var grat = null,
          tjK = "";
        function marcas() {
          var l = calcular().lista,
            h = {
              prenda: !0,
              color: S.color.name !== "Gris jaspeado" || !!partesR(),
              diseno: l.some(function (t) {
                return t.obj.archivo;
              }),
              texto: l.some(function (t) {
                return t.obj.type === "i-text";
              }),
              foto: l.some(function (t) {
                return t.obj.archivo;
              }),
            };
          $$(".u8-riel button", W).forEach(function (b) {
            b.classList.toggle("ya", !!h[b.dataset.c]);
          });
          var g = l.some(function (t) {
              return t.gratis;
            }),
            gk = g + "|" + !!grande() + S.prenda;
          gk !== grat &&
            ((grat = gk),
            $$(".u8-pr", W).forEach(function (e) {
              ((e.textContent = precioD(e.dataset.cm ? GM() : defCm())),
                e.classList.toggle("g", !g));
            }));
          var gd = $(".est-saved", root);
          (gd && l.length && (gd.style.display = "none"),
            ($(".u8-n", W).textContent = NOM()),
            ($(".u8-res small", W).textContent = l.length
              ? l.length + " dise\xF1o" + (l.length > 1 ? "s" : "")
              : "Agrega im\xE1genes o texto"));
        }
        var res8 = resumen;
        resumen = function () {
          var c = res8(),
            x = S.outfit.reduce(function (t, o) {
              return t + o.p;
            }, 0);
          (x &&
            $$(".est-total").forEach(function (e) {
              e.textContent = money(c.total + x - 5);
            }),
            marcas(),
            pintarX());
          var k = S.prenda + S.color.name + JSON.stringify(S.partes);
          return (k !== tjK && cat === "prenda" && ((tjK = k), tarjetas()), c);
        };
        var mv8 = mostrarVista;
        mostrarVista = function (v, d) {
          (mv8(v, d), partes(), (grat = null), marcas());
        };
        var pan8 = panel;
        panel = function () {
          pan8();
          var o = canvas.getActiveObject();
          if ((root.classList.toggle("u8-ed", !!o), !!o)) {
            if (o.type === "i-text") {
              var t = String(txtDe(o)).slice(0, 12) || "Aa";
              $$(".u7-letras button", sel).forEach(function (b) {
                b.textContent = t;
              });
            }
            $$(".u8-or button", sel).forEach(function (b) {
              var a = b.dataset.a;
              ((b.hidden = a === "ap" && o.type !== "i-text"),
                b.classList.toggle(
                  "on",
                  a === "ap"
                    ? !!o.apil
                    : !o.apil &&
                        ((Math.round(o.angle || 0) + 540) % 360) - 180 === +a,
                ));
            });
          }
        };
        var tot = $(".tot", sum),
          of = document.createElement("div");
        ((of.className = "u8-of"),
          (of.hidden = !0),
          (of.innerHTML =
            '<h4>Completa tu outfit</h4><p>Suma un complemento y tu prenda baja <b>$5</b>. Se descuenta solo en el carrito.</p><div class="u8-tabs"></div><div class="u8-ofl"></div>'),
          tot.parentNode.insertBefore(of, tot));
        var TIP = [
            "Medias",
            "Gorras",
            "Joyer\xEDa",
            "Gafas",
            "Correas",
            "Billeteras",
            "Mochilas",
            "Relojes",
          ],
          OF = null,
          ot = "Para ti";
        function cargaOf() {
          OF ||
            ((OF = []),
            fetch(
              location.origin +
                "/collections/ind-complements/products.json?limit=250",
            )
              .then(function (r) {
                return r.json();
              })
              .then(function (j) {
                ((OF = j.products
                  .filter(function (p) {
                    return (
                      TIP.indexOf(p.product_type) >= 0 &&
                      p.images.length &&
                      !/anillo/i.test(p.title)
                    );
                  })
                  .map(function (p) {
                    var vs = p.variants.filter(function (v) {
                      return v.available;
                    });
                    return {
                      t: p.title,
                      k: p.product_type,
                      h: p.handle,
                      img: p.images[0].src,
                      vs: vs,
                      p: vs.length ? +vs[0].price : 0,
                    };
                  })
                  .filter(function (p) {
                    return p.vs.length && p.p > 0;
                  })
                  .sort(function (a, b) {
                    return a.p - b.p;
                  })),
                  OF.length && ((of.hidden = !1), pintaOf()));
              })
              .catch(function () {
                OF = null;
              }));
        }
        function pintaOf() {
          var ks = ["Para ti"].concat(
              TIP.filter(function (k) {
                return OF.some(function (p) {
                  return p.k === k;
                });
              }),
            ),
            l;
          if (ot === "Para ti") {
            l = [];
            for (var r = 0; r < 2; r++)
              TIP.forEach(function (k) {
                var q = OF.filter(function (p) {
                  return p.k === k;
                })[r];
                q && (r === 0 || l.length < 12) && l.push(q);
              });
          } else
            l = OF.filter(function (p) {
              return p.k === ot;
            }).slice(0, 16);
          (($(".u8-tabs", of).innerHTML = ks
            .map(function (k) {
              return (
                '<button type="button"' +
                (k === ot ? ' class="on"' : "") +
                ">" +
                k +
                "</button>"
              );
            })
            .join("")),
            $$(".u8-tabs button", of).forEach(function (b) {
              b.onclick = function () {
                ((ot = b.textContent),
                  pintaOf(),
                  ($(".u8-ofl", of).scrollLeft = 0));
              };
            }),
            ($(".u8-ofl", of).innerHTML = l
              .map(function (p) {
                var en = S.outfit.find(function (o) {
                  return o.h === p.h;
                });
                return (
                  '<div class="' +
                  (en ? "ya" : "") +
                  '" data-h="' +
                  p.h +
                  '"><img src="' +
                  p.img +
                  (p.img.indexOf("?") < 0 ? "?" : "&") +
                  'width=240" alt="" loading="lazy"><span>' +
                  esc(p.t) +
                  "</span>" +
                  (p.vs.length > 1
                    ? '<select aria-label="Opci\xF3n de ' +
                      esc(p.t) +
                      '">' +
                      p.vs
                        .map(function (v) {
                          return (
                            '<option value="' +
                            v.id +
                            '"' +
                            (en && en.id === v.id ? " selected" : "") +
                            ">" +
                            esc(v.title) +
                            "</option>"
                          );
                        })
                        .join("") +
                      "</select>"
                    : "") +
                  "<b>" +
                  money(p.p) +
                  '</b><button type="button" aria-label="' +
                  (en ? "Quitar " : "Agregar ") +
                  esc(p.t) +
                  '">' +
                  (en ? IC.ok : IC.mas) +
                  "</button></div>"
                );
              })
              .join("")),
            $$(".u8-ofl>div", of).forEach(function (d) {
              var p = OF.find(function (q) {
                  return q.h === d.dataset.h;
                }),
                s = $("select", d),
                poner = function () {
                  var v = s
                    ? p.vs.find(function (x) {
                        return x.id === +s.value;
                      })
                    : p.vs[0];
                  ((S.outfit = S.outfit.filter(function (o) {
                    return o.h !== p.h;
                  })),
                    S.outfit.push({
                      id: v.id,
                      h: p.h,
                      n: p.t + (s ? " \xB7 " + v.title : ""),
                      p: +v.price,
                    }));
                };
              (($("button", d).onclick = function () {
                var y = of.scrollTop,
                  x = $(".u8-ofl", of).scrollLeft;
                (S.outfit.some(function (o) {
                  return o.h === p.h;
                })
                  ? (S.outfit = S.outfit.filter(function (o) {
                      return o.h !== p.h;
                    }))
                  : (poner(), ev("est8_outfit")),
                  pintaOf(),
                  ($(".u8-ofl", of).scrollLeft = x),
                  resumen());
              }),
                s &&
                  (s.onchange = function () {
                    S.outfit.some(function (o) {
                      return o.h === p.h;
                    }) && (poner(), resumen());
                  }));
            }));
        }
        var dlx = document.createElement("dl");
        ((dlx.className = "u8-dlx"),
          of.parentNode.insertBefore(dlx, of.nextSibling));
        function pintarX() {
          dlx.innerHTML =
            S.outfit
              .map(function (o) {
                return "<dt>" + esc(o.n) + "</dt><dd>+" + money(o.p) + "</dd>";
              })
              .join("") +
            (S.outfit.length
              ? '<dt>Descuento por armar tu outfit</dt><dd class="g">-$5</dd>'
              : "");
        }
        var ab8 = window.__estAlAbrir;
        window.__estAlAbrir = function () {
          (ab8 && ab8(), cargaOf());
        };
        var vb = $(".u7-nota button", sum);
        $$(".u7-nota button", sum).forEach(function (b) {
          /Agregar mi/.test(b.textContent) &&
            (b.onclick = function () {
              (cerrar(), ir("diseno", !0));
            });
        });
        var gs = document.createElement("div");
        ((gs.className = "u8-gs"),
          (gs.innerHTML =
            '<button type="button" data-k="guardar">Guardar</button><button type="button" data-k="compartir">Compartir</button><button type="button" data-k="bajar">Descargar foto</button><button type="button" data-k="nuevo">Empezar de cero</button>'),
          W.insertBefore(gs, $(".u8-bar", W)));
        var ms = document.createElement("p");
        ((ms.className = "u8-ayuda est-gs-msg"),
          ms.setAttribute("role", "status"),
          W.insertBefore(ms, $(".u8-bar", W)),
          $$("button", gs).forEach(function (b) {
            b.onclick = function () {
              var q = {
                  guardar: ".est-cot .est-guardar",
                  compartir: ".est-cot .est-compartir",
                  bajar: ".est-cot .est-bajar",
                  nuevo: ".est-reinicio",
                }[b.dataset.k],
                e = $(q, root);
              (e && e.click(),
                b.dataset.k === "nuevo" &&
                  setTimeout(function () {
                    (partes(), marcas(), tarjetas());
                  }, 60));
            };
          }),
          (window.__est8 = {
            ir: ir,
            pinta: pinta,
            S: S,
            canvas: canvas,
            combo: ponerCombo,
            texto: ponerTexto,
          }),
          diseños(),
          muestras(),
          paleta(),
          partes(),
          ir(/^#(d|idea)=/.test(location.hash) ? "color" : "prenda"),
          setTimeout(function () {
            (tarjetas(), partes(), marcas());
          }, 900));
      })(),
      ORDER.forEach(cargarVista),
      setColor(S.color),
      loadView("frente"),
      fit(),
      setTimeout(fit, 300),
      (window.__estListo = 1),
      resumen(),
      window.__estAbrir && window.__estAbrir(),
      document.fonts &&
        document.fonts.ready &&
        document.fonts.ready.then(function () {
          canvas.requestRenderAll();
        }));
  })());
