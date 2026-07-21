import io
import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def generar_excel_estado_pago(razon_social: str, rut: str, fecha_inicio: str, fecha_fin: str, ordenes) -> io.BytesIO:
    """
    Genera un informe Excel (.xlsx) estructurado con el estado de pago del período seleccionado
    para una empresa, basado exactamente en el formato del exportador del escritorio local (exporter.py).
    Retorna un buffer en memoria BytesIO.
    """
    wb = Workbook()
    ws = wb.active
    ws.title = "Estado de Pago"
    
    # Asegurar que las cuadrículas se muestren
    ws.views.sheetView[0].showGridLines = True
    
    # --- ESTILOS DE DISEÑO (Alineados con el proyecto local) ---
    font_titulo = Font(name="Calibri", size=16, bold=True, color="1B365D")
    font_meta = Font(name="Calibri", size=11, bold=True)
    font_header = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    font_body = Font(name="Calibri", size=11)
    font_total = Font(name="Calibri", size=12, bold=True, color="1B365D")
    
    fill_header = PatternFill(start_color="1B365D", end_color="1B365D", fill_type="solid") # Azul oscuro
    fill_total = PatternFill(start_color="D9E1F2", end_color="D9E1F2", fill_type="solid")  # Azul pastel
    
    align_center = Alignment(horizontal="center", vertical="center")
    align_left = Alignment(horizontal="left", vertical="center")
    align_right = Alignment(horizontal="right", vertical="center")
    
    thin_border_side = Side(border_style="thin", color="D9D9D9")
    thick_border_top = Side(border_style="medium", color="1B365D")
    double_border_bottom = Side(border_style="double", color="1B365D")
    
    border_data = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)
    border_total = Border(top=thick_border_top, bottom=double_border_bottom, left=thin_border_side, right=thin_border_side)
    
    # --- CONSTRUCCIÓN DEL DOCUMENTO ---
    
    # 1. Encabezado Institucional
    ws.merge_cells("A1:G1")
    ws["A1"] = "ESTADO DE PAGO / FACTURACIÓN - VULCANIZACIÓN"
    ws["A1"].font = font_titulo
    ws["A1"].alignment = align_left
    ws.row_dimensions[1].height = 30
    
    # Metadatos (Fila 3 y 4)
    ws["A3"] = "Razón Social:"
    ws["A3"].font = font_meta
    ws["B3"] = razon_social
    ws["B3"].font = font_body
    
    ws["D3"] = "RUT Empresa:"
    ws["D3"].font = font_meta
    ws["E3"] = rut
    ws["E3"].font = font_body
    
    ws["A4"] = "Período:"
    ws["A4"].font = font_meta
    ws["B4"] = f"Desde {fecha_inicio} hasta {fecha_fin}"
    ws["B4"].font = font_body
    
    ws["D4"] = "Fecha Emisión:"
    ws["D4"].font = font_meta
    ws["E4"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    ws["E4"].font = font_body
    
    # 2. Encabezados de Tabla (Fila 6)
    headers = [
        "N° Órden",
        "Fecha",
        "Patente",
        "Chofer",
        "Detalle del Servicio",
        "Cantidad",
        "Valor Total ($)"
    ]
    
    start_row = 6
    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=start_row, column=col_idx, value=header)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = align_center if col_idx in [1, 2, 3, 6] else (align_right if col_idx == 7 else align_left)
        cell.border = border_data
    
    ws.row_dimensions[start_row].height = 25
    
    # 3. Escribir Datos (Fila 7 en adelante)
    current_row = start_row + 1
    
    for ord_info in ordenes:
        # Desempaquetar orden (orden de los campos seleccionados en el join del crud)
        # numero_orden, fecha, patente, detalle_servicio, cantidad, valor_total, metodo_pago, nombre_chofer, razon_social, rut
        num_o, fecha, patente, detalle, cant, total, metodo, chofer, _, _ = ord_info
        
        ws.cell(row=current_row, column=1, value=num_o).alignment = align_center
        ws.cell(row=current_row, column=2, value=str(fecha)).alignment = align_center
        ws.cell(row=current_row, column=3, value=patente).alignment = align_center
        ws.cell(row=current_row, column=4, value=chofer or "N/A").alignment = align_left
        ws.cell(row=current_row, column=5, value=detalle).alignment = align_left
        ws.cell(row=current_row, column=6, value=cant).alignment = align_center
        
        cell_valor = ws.cell(row=current_row, column=7, value=float(total))
        cell_valor.alignment = align_right
        cell_valor.number_format = '"$"#,##0'
        
        # Aplicar estilos corporativos a las celdas
        for col_idx in range(1, 8):
            c = ws.cell(row=current_row, column=col_idx)
            c.font = font_body
            c.border = border_data
            
        ws.row_dimensions[current_row].height = 20
        current_row += 1
        
    # 4. Fila de Total a Facturar
    ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=6)
    cell_total_label = ws.cell(row=current_row, column=1, value="TOTAL A FACTURAR")
    cell_total_label.font = font_total
    cell_total_label.alignment = align_right
    cell_total_label.fill = fill_total
    
    # Fórmulas de suma nativa
    formula_total = f"=SUM(G{start_row + 1}:G{current_row - 1})"
    cell_total_val = ws.cell(row=current_row, column=7, value=formula_total)
    cell_total_val.font = font_total
    cell_total_val.alignment = align_right
    cell_total_val.number_format = '"$"#,##0'
    cell_total_val.fill = fill_total
    
    # Bordes de contabilidad a la fila de total
    for col_idx in range(1, 8):
        c = ws.cell(row=current_row, column=col_idx)
        c.border = border_total
        
    ws.row_dimensions[current_row].height = 25
    
    # 5. Autoajustar ancho de columnas
    for col in ws.columns:
        max_len = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            # Ignorar las filas de encabezado de título superior
            if cell.row < start_row:
                continue
            val_str = str(cell.value or "")
            if cell.number_format == '"$"#,##0' and isinstance(cell.value, (int, float)):
                val_str = f"${cell.value:,.0f}"
            max_len = max(max_len, len(val_str))
        ws.column_dimensions[col_letter].width = max(max_len + 4, 12)
        
    # Ancho mínimo específico para Detalle del Servicio
    ws.column_dimensions["E"].width = max(ws.column_dimensions["E"].width, 30)
    
    # Guardar en buffer en memoria
    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    
    return buffer
