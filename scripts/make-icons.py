#!/usr/bin/env python3
"""توليد أيقونة تطبيق "تدقيق الكهرباء" بصيغ PNG و ICO
(برق أبيض على خلفية متدرجة من الأصفر إلى البرتقالي)"""

from PIL import Image, ImageDraw
import os

SIZE = 1024

def vertical_gradient(size, top, bottom):
    """إنشاء تدرج عمودي بين لونين"""
    base = Image.new('RGB', (1, size))
    for y in range(size):
        t = y / (size - 1)
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        base.putpixel((0, y), (r, g, b))
    return base.resize((size, size))

def make_icon():
    # الخلفية: تدرج أصفر -> برتقالي (متناسق مع هوية التطبيق الحالية)
    bg = vertical_gradient(SIZE, (250, 190, 30), (234, 88, 12)).convert('RGBA')

    # قناع مستطيل مستدير الزوايا
    mask = Image.new('L', (SIZE, SIZE), 0)
    d = ImageDraw.Draw(mask)
    radius = 230
    d.rounded_rectangle([0, 0, SIZE - 1, SIZE - 1], radius=radius, fill=255)

    icon = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    icon.paste(bg, (0, 0), mask)

    draw = ImageDraw.Draw(icon)

    # شكل البرق (إحداثيات مضلع على شبكة 1024)
    bolt = [
        (585, 90),
        (270, 570),
        (465, 570),
        (395, 930),
        (760, 430),
        (555, 430),
    ]

    # ظل خفيف للبرق
    shadow = [(x + 14, y + 14) for (x, y) in bolt]
    draw.polygon(shadow, fill=(120, 53, 15, 90))

    # البرق الأبيض
    draw.polygon(bolt, fill=(255, 255, 255, 255))

    return icon

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    icons_dir = os.path.join(root, 'desktop', 'icons')
    public_dir = os.path.join(root, 'public')
    os.makedirs(icons_dir, exist_ok=True)
    os.makedirs(public_dir, exist_ok=True)

    icon = make_icon()

    # PNG كبير للتطبيق والواجهة
    icon.save(os.path.join(icons_dir, 'icon.png'), 'PNG')
    icon.save(os.path.join(public_dir, 'icon.png'), 'PNG')

    # ملف ICO متعدد الأحجام لويندوز
    ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    icon.save(
        os.path.join(icons_dir, 'icon.ico'),
        format='ICO',
        sizes=ico_sizes,
    )

    print('تم إنشاء الأيقونات في desktop/icons و public')

if __name__ == '__main__':
    main()
