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
    DISPLAY "P|FIELD-06|6-in-1 USB-C Hub|4900|11|Desk|One neat home for all your connections.|/assets/dock.jpg|Lasse Jensen|https://unsplash.com/photos/black-and-gray-portable-speaker-on-white-book-4nVJUZEJb3s|50".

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
    END-EVALUATE.
