import xlsxwriter as x
w=x.Workbook('src/reports/report-template.xlsx',{'constant_memory':True})
navy='#232452'
green='#047857'
rose='#BE365C'
violet='#5142DC'
rupiah='"Rp" #,##0;[Red]-"Rp" #,##0;"Rp" 0'
def fmt(bg,fg='white',size=11,bold=True,num='General',align='left'):
 return w.add_format(dict(bg_color=bg,font_color=fg,bold=bold,font_size=size,font_name='Calibri',valign='vcenter',align=align,indent=1,num_format=num))
def sheet(name,color):
 s=w.add_worksheet(name)
 s.hide_gridlines(2)
 s.set_tab_color(color)
 s.set_landscape()
 s.fit_to_pages(1,0)
 s.set_margins(.25,.25,.4,.4)
 s.set_footer('&LSaku   /   '+name+'&R&P / &N')
 return s
s=sheet('Ringkasan',violet)
s.set_column('A:L',11)
s.set_default_row(21)
s.set_row(0,36)
s.merge_range('A1:L1','SAKU    /    Laporan keuangan',fmt(navy,size=18))
s.merge_range('A2:L2','PERIODE',fmt(navy,'#D4D5FA'))
for i,(label,c) in enumerate(zip(['PEMASUKAN','PENGELUARAN','ARUS KAS BERSIH'],[green,rose,violet])):
 s.merge_range(3,i*4,3,i*4+3,label,fmt(c,size=10))
s.set_row(4,33)
for i,c in enumerate([green,rose,violet]):
 s.merge_range(4,i*4,4,i*4+3,0,fmt(c,size=16,num=rupiah))
for r,label in [(6,'GRUP TERTINGGI'),(8,'GRUP TERENDAH')]:
 for i,c in enumerate([green,rose]):
  s.merge_range(r,6*i,r,6*i+5,label+'   /   '+['PEMASUKAN','PENGELUARAN'][i],fmt('#EBEDF6',c,10))
 for i in range(2):
  s.merge_range(r+1,i*6,r+1,i*6+5,'LABEL'+str(r)+str(i),fmt('#F5F6FA',navy,12))
s.merge_range('A12:L12','Grafik menampilkan hingga 8 grup terbesar pada tiap jenis transaksi. Lihat seluruh peringkat di tab Pemasukan dan Pengeluaran.',fmt('#F0EEFF',navy,10,False))
s.print_area('A1:L26')
s.fit_to_pages(1,1)
for i,(name,c) in enumerate([('Pemasukan',green),('Pengeluaran',rose),('Transaksi',violet)]):
 t=sheet(name,c)
 headers=['Grup','Total (Rp)','Porsi','Jumlah transaksi','Rata-rata (Rp)','Terkecil (Rp)','Terbesar (Rp)'] if i<2 else ['Tanggal','Keterangan','Grup','Metode','Jenis','Pemasukan (Rp)','Pengeluaran (Rp)']
 widths=[32,22,14,21,22,22,22] if i<2 else [16,44,25,19,16,21,21]
 formats=['General',rupiah,'0.0%','0',rupiah,rupiah,rupiah] if i<2 else ['dd mmm yyyy']+['General']*4+[rupiah]*2
 t.set_row(0,32)
 t.merge_range('A1:G1','SAKU    /    '+name,fmt(navy,size=16))
 t.merge_range('A2:G2','PERIODE',fmt('#EBEDF6',navy))
 t.set_row(1,23)
 t.set_row(2,26)
 for j,h in enumerate(headers):
  t.set_column(j,j,widths[j])
  t.write(2,j,h,fmt(c))
 for k,bg in enumerate(['#FFFFFF','#F3F5FB']):
  t.set_row(k+3,23)
  for j,n in enumerate(formats):
   t.write(k+3,j,'DATA',fmt(bg,navy,11,False,n,'left' if n=='General' else 'right'))
 t.autofilter('A3:G5')
 t.freeze_panes(3,1)
 t.repeat_rows(0,2)
 if i==2:continue
 t.conditional_format('B4:B5',{'type':'data_bar','bar_color':['#93DDC5','#F7B4C6'][i],'min_type':'num','min_value':0})
 chart=w.add_chart({'type':'bar'})
 chart.add_series({'name':name,'categories':[name,3,0,4,0],'values':[name,3,1,4,1],'categories_data':['a','b'],'values_data':[2,1],'fill':{'color':c},'border':{'none':True},'data_labels':{'value':True,'num_format':'#,##0','position':'outside_end','font':{'size':9}}})
 chart.set_title({'name':name+' per grup (Rp)','name_font':{'size':13,'color':navy}})
 chart.set_y_axis({'reverse':True,'num_font':{'size':10},'line':{'none':True}})
 chart.set_x_axis({'visible':False,'min':0,'major_gridlines':{'visible':False}})
 chart.set_legend({'none':True})
 chart.set_size({'width':484,'height':364})
 s.insert_chart(12,i*6,chart)
w.close()

