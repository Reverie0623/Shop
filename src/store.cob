IDENTIFICATION DIVISION.
PROGRAM-ID. NORTHSTAR-STORE.

DATA DIVISION.
WORKING-STORAGE SECTION.
01 WS-INPUT PIC X(80).
01 WS-ACTION PIC X.
01 WS-COUNT PIC 99.
01 WS-COUNT-TEXT PIC X(2).
01 WS-IDX PIC 99.
01 WS-PREV-IDX PIC 99.
01 WS-SKU PIC X(12).
01 WS-QTY-TEXT PIC X(3).
01 WS-QTY PIC 999.
01 WS-PRICE PIC 9(7) COMP-5.
01 WS-STOCK PIC 999.
01 WS-LINE-SUBTOTAL PIC 9(9) COMP-5.
01 WS-SUBTOTAL PIC 9(9) COMP-5 VALUE 0.
01 WS-TAX PIC 9(9) COMP-5.
01 WS-TOTAL PIC 9(9) COMP-5.
01 WS-OUTPUT-PRICE PIC 9(7).
01 WS-OUTPUT-LINE-SUBTOTAL PIC 9(9).
01 WS-OUTPUT-SUBTOTAL PIC 9(9).
01 WS-OUTPUT-TAX PIC 9(9).
01 WS-OUTPUT-TOTAL PIC 9(9).
01 WS-ITEMS.
   05 WS-ITEM OCCURS 20 TIMES.
      10 WS-ITEM-SKU PIC X(12).
      10 WS-ITEM-QTY PIC 999.
      10 WS-ITEM-PRICE PIC 9(7) COMP-5.
      10 WS-ITEM-SUBTOTAL PIC 9(9) COMP-5.

PROCEDURE DIVISION.
MAIN.
    ACCEPT WS-INPUT
    MOVE WS-INPUT(1:1) TO WS-ACTION
    EVALUATE WS-ACTION
        WHEN "L"
            PERFORM LIST-PRODUCTS
        WHEN "O"
            PERFORM PROCESS-ORDER
        WHEN OTHER
            DISPLAY "ERROR|Unknown request."
            MOVE 1 TO RETURN-CODE
    END-EVALUATE
    STOP RUN.

LIST-PRODUCTS.
    DISPLAY "P|FIELD-01|Studio Wireless Headphones|24900|8|Audio|Quietly brilliant, all-day comfort.|/assets/headphones.jpg|Luke Peterson|https://unsplash.com/photos/black-wireless-headphones-on-white-table-lUMj2Zv5HUE|56"
    DISPLAY "P|FIELD-02|Type 01 Mechanical Keyboard|11900|12|Desk|A satisfying little upgrade to your desk.|/assets/keyboard.jpg|Jay Zhang|https://unsplash.com/photos/white-green-and-blue-computer-keyboard-ZByWaPXD2fU|50"
    DISPLAY "P|FIELD-03|Magnetic Charging Stand|6900|24|Power|A tidy landing spot for your phone.|/assets/charger.jpg|Studio Proper|https://unsplash.com/photos/black-and-gray-computer-mouse-beside-black-computer-keyboard-EfwdRR4OYAM|68"
    DISPLAY "P|FIELD-04|Pocket Bluetooth Speaker|9900|15|Audio|Lovely sound, small-space friendly.|/assets/speaker.jpg|Emiliano Cicero|https://unsplash.com/photos/black-and-silver-speaker-on-white-table-lq87UxGSiEQ|52"
    DISPLAY "P|FIELD-05|RX100 Compact Camera|64900|6|Photo|A pocket-sized camera for the long way home.|/assets/camera.jpg|C D-X|https://unsplash.com/photos/black-sony-point-and-shoot-camera-on-yellow-surface-5qT09yIbROk|50"
    DISPLAY "P|FIELD-06|6-in-1 USB-C Hub|4900|11|Desk|One neat home for all your connections.|/assets/dock.jpg|Lasse Jensen|https://unsplash.com/photos/black-and-gray-portable-speaker-on-white-book-4nVJUZEJb3s|50"
    DISPLAY "P|FIELD-07|QuietPods Wireless Earbuds|13900|18|Audio|A quieter way to keep the music close.|/assets/earbuds.jpg|Daniel Romero|https://unsplash.com/photos/shallow-focus-photo-of-apple-airpods-AgLMrojqjAM|52"
    DISPLAY "P|FIELD-08|Studio Wireless Headphones|28900|7|Audio|Rich, balanced sound for a slower afternoon.|/assets/over-ear-headphones.jpg|Daniel Romero|https://unsplash.com/photos/black-and-white-headphones-on-white-table-6V5vTuoeCZg|50"
    DISPLAY "P|FIELD-09|Boom Portable Speaker|12900|13|Audio|Room-filling sound in a compact form.|/assets/portable-speaker.jpg|Nejc Soklic|https://unsplash.com/photos/black-jbl-portable-speaker-on-brown-wooden-table-g5Y5kjOwGwQ|50"
    DISPLAY "P|FIELD-10|Halo Adjustable Desk Lamp|8900|10|Desk|Warm, focused light for your favorite corner.|/assets/desk-lamp.jpg|Andrej Lisakov|https://unsplash.com/photos/gray-balanced-arm-lamp-on-brown-wooden-table-3A4XZUopCJA|48"
    DISPLAY "P|FIELD-11|Precision Wireless Mouse|7900|18|Desk|A smooth, quiet companion for long workdays.|/assets/wireless-mouse.jpg|Oscar Ivan Esquivel Arteaga|https://unsplash.com/photos/closeup-photo-of-gray-and-black-cordless-mouse-ZtxED1cpB1E|54"
    DISPLAY "P|FIELD-12|Pocket SSD 1TB|15900|9|Desk|Fast, pocket-sized space for the things you make.|/assets/portable-ssd.jpg|Ian Powell|https://unsplash.com/photos/black-samsung-harddrive-on-blue-table-lBafubVUkDo|50"
    DISPLAY "P|FIELD-13|Ember Mechanical Keyboard|14900|8|Desk|A satisfying, tactile home for every keystroke.|/assets/mechanical-keyboard.jpg|Stefen Tan|https://unsplash.com/photos/black-and-orange-computer-keyboard-KYw1eUx1J7Y|50"
    DISPLAY "P|FIELD-14|Trio USB-C GaN Charger|5900|20|Power|One small charger for the whole everyday kit.|/assets/gan-charger.jpg|Homemade Media|https://unsplash.com/photos/white-apple-charging-adapter-on-white-table-6l5z2EPrnFc|50"
    DISPLAY "P|FIELD-15|MagSafe Power Bank|7900|16|Power|A little extra charge for days away from home.|/assets/power-bank.jpg|I'M ZION|https://unsplash.com/photos/black-smartphone-and-green-powerbank-close-up-photography-APdfyW0Aq-E|50"
    DISPLAY "P|FIELD-16|Braided USB-C Cable|2400|34|Power|A durable everyday cable with a little color.|/assets/usb-c-cable.jpg|Lucian Alexe|https://unsplash.com/photos/orange-usb-cables-yh0UtueiZ-I|50"
    DISPLAY "P|FIELD-17|Pocket Digital Camera|39900|6|Photo|A small camera for the moments worth keeping.|/assets/pocket-camera.jpg|Alexander Andrews|https://unsplash.com/photos/silver-and-black-kodak-dslr-camera-VLGWE_SumrA|50"
    DISPLAY "P|FIELD-18|35mm Prime Lens|34900|4|Photo|A bright, characterful lens for everyday stories.|/assets/camera-lens.jpg|Indra Projects|https://unsplash.com/photos/close-up-of-a-camera-lens-with-reflections-PF3X9LjkcSo|50"
    DISPLAY "P|FIELD-19|Travel Tripod|9900|7|Photo|A steady little helper for sharper memories.|/assets/travel-tripod.jpg|Sirisvisual|https://unsplash.com/photos/camera-on-tripod-with-zoom-lens-IcwAKUhNGXs|50".

PROCESS-ORDER.
    ACCEPT WS-INPUT
    MOVE WS-INPUT(1:2) TO WS-COUNT-TEXT
    IF WS-COUNT-TEXT IS NOT NUMERIC
        DISPLAY "ERROR|Order item count must be numeric."
        MOVE 1 TO RETURN-CODE
        EXIT PARAGRAPH
    END-IF
    MOVE WS-COUNT-TEXT TO WS-COUNT
    IF WS-COUNT < 1 OR WS-COUNT > 20
        DISPLAY "ERROR|An order must contain between 1 and 20 products."
        MOVE 1 TO RETURN-CODE
        EXIT PARAGRAPH
    END-IF

    PERFORM VARYING WS-IDX FROM 1 BY 1 UNTIL WS-IDX > WS-COUNT
        ACCEPT WS-INPUT
        MOVE SPACES TO WS-SKU WS-QTY-TEXT
        UNSTRING WS-INPUT DELIMITED BY SPACE INTO WS-SKU WS-QTY-TEXT
            END-UNSTRING
        IF WS-QTY-TEXT IS NOT NUMERIC
            DISPLAY "ERROR|Quantity must be a whole number."
            MOVE 1 TO RETURN-CODE
            EXIT PARAGRAPH
        END-IF
        MOVE WS-QTY-TEXT TO WS-QTY
        IF WS-QTY < 1
            DISPLAY "ERROR|Choose a quantity of at least one."
            MOVE 1 TO RETURN-CODE
            EXIT PARAGRAPH
        END-IF

        PERFORM LOOK-UP-PRODUCT
        IF WS-PRICE = 0
            DISPLAY "ERROR|That product is not in our shop."
            MOVE 1 TO RETURN-CODE
            EXIT PARAGRAPH
        END-IF
        IF WS-QTY > WS-STOCK
            DISPLAY "ERROR|That quantity is more than we have in stock."
            MOVE 1 TO RETURN-CODE
            EXIT PARAGRAPH
        END-IF

        PERFORM VARYING WS-PREV-IDX FROM 1 BY 1 UNTIL WS-PREV-IDX >= WS-IDX
            IF WS-ITEM-SKU(WS-PREV-IDX) = WS-SKU
                DISPLAY "ERROR|Add each product to your order only once."
                MOVE 1 TO RETURN-CODE
                EXIT PARAGRAPH
            END-IF
        END-PERFORM

        MOVE WS-SKU TO WS-ITEM-SKU(WS-IDX)
        MOVE WS-QTY TO WS-ITEM-QTY(WS-IDX)
        MOVE WS-PRICE TO WS-ITEM-PRICE(WS-IDX)
        COMPUTE WS-LINE-SUBTOTAL = WS-PRICE * WS-QTY
        MOVE WS-LINE-SUBTOTAL TO WS-ITEM-SUBTOTAL(WS-IDX)
        ADD WS-LINE-SUBTOTAL TO WS-SUBTOTAL
    END-PERFORM

    PERFORM VARYING WS-IDX FROM 1 BY 1 UNTIL WS-IDX > WS-COUNT
        MOVE WS-ITEM-PRICE(WS-IDX) TO WS-OUTPUT-PRICE
        MOVE WS-ITEM-SUBTOTAL(WS-IDX) TO WS-OUTPUT-LINE-SUBTOTAL
        DISPLAY "LINE|" FUNCTION TRIM(WS-ITEM-SKU(WS-IDX)) "|"
            WS-ITEM-QTY(WS-IDX) "|" WS-OUTPUT-PRICE "|"
            WS-OUTPUT-LINE-SUBTOTAL
    END-PERFORM
    COMPUTE WS-TAX = (WS-SUBTOTAL * 825 + 5000) / 10000
    COMPUTE WS-TOTAL = WS-SUBTOTAL + WS-TAX
    MOVE WS-SUBTOTAL TO WS-OUTPUT-SUBTOTAL
    MOVE WS-TAX TO WS-OUTPUT-TAX
    MOVE WS-TOTAL TO WS-OUTPUT-TOTAL
    DISPLAY "TOTAL|" WS-OUTPUT-SUBTOTAL "|" WS-OUTPUT-TAX "|"
        WS-OUTPUT-TOTAL.

LOOK-UP-PRODUCT.
    MOVE 0 TO WS-PRICE WS-STOCK
    EVALUATE WS-SKU
        WHEN "FIELD-01"
            MOVE 24900 TO WS-PRICE
            MOVE 8 TO WS-STOCK
        WHEN "FIELD-02"
            MOVE 11900 TO WS-PRICE
            MOVE 12 TO WS-STOCK
        WHEN "FIELD-03"
            MOVE 6900 TO WS-PRICE
            MOVE 24 TO WS-STOCK
        WHEN "FIELD-04"
            MOVE 9900 TO WS-PRICE
            MOVE 15 TO WS-STOCK
        WHEN "FIELD-05"
            MOVE 64900 TO WS-PRICE
            MOVE 6 TO WS-STOCK
        WHEN "FIELD-06"
            MOVE 4900 TO WS-PRICE
            MOVE 11 TO WS-STOCK
        WHEN "FIELD-07"
            MOVE 13900 TO WS-PRICE
            MOVE 18 TO WS-STOCK
        WHEN "FIELD-08"
            MOVE 28900 TO WS-PRICE
            MOVE 7 TO WS-STOCK
        WHEN "FIELD-09"
            MOVE 12900 TO WS-PRICE
            MOVE 13 TO WS-STOCK
        WHEN "FIELD-10"
            MOVE 8900 TO WS-PRICE
            MOVE 10 TO WS-STOCK
        WHEN "FIELD-11"
            MOVE 7900 TO WS-PRICE
            MOVE 18 TO WS-STOCK
        WHEN "FIELD-12"
            MOVE 15900 TO WS-PRICE
            MOVE 9 TO WS-STOCK
        WHEN "FIELD-13"
            MOVE 14900 TO WS-PRICE
            MOVE 8 TO WS-STOCK
        WHEN "FIELD-14"
            MOVE 5900 TO WS-PRICE
            MOVE 20 TO WS-STOCK
        WHEN "FIELD-15"
            MOVE 7900 TO WS-PRICE
            MOVE 16 TO WS-STOCK
        WHEN "FIELD-16"
            MOVE 2400 TO WS-PRICE
            MOVE 34 TO WS-STOCK
        WHEN "FIELD-17"
            MOVE 39900 TO WS-PRICE
            MOVE 6 TO WS-STOCK
        WHEN "FIELD-18"
            MOVE 34900 TO WS-PRICE
            MOVE 4 TO WS-STOCK
        WHEN "FIELD-19"
            MOVE 9900 TO WS-PRICE
            MOVE 7 TO WS-STOCK
    END-EVALUATE.
