/*
 * Decompiled with CFR 0.152.
 * 
 * Could not load the following classes:
 *  org.jetbrains.annotations.Nullable
 */
package com.mlauncher.bootstrap.ui.swing;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;
import javax.swing.JFrame;


public class SwingHelper {
    /*
     * Enabled aggressive block sorting
     * Enabled unnecessary exception pruning
     * Enabled aggressive exception aggregation
     */
    
    public static BufferedImage readBufferedImage(Class<?> clazz, String path) {
        try (InputStream input = clazz.getResourceAsStream(path);){
            if (input == null) {
                BufferedImage bufferedImage2 = null;
                return bufferedImage2;
            }
            BufferedImage bufferedImage = ImageIO.read(input);
            return bufferedImage;
        }
        catch (IOException iOException) {
            return null;
        }
    }

    public static void setFrameIcon(JFrame frame, Class<?> clazz, String path) {
        BufferedImage image = SwingHelper.readBufferedImage(clazz, path);
        if (image != null) {
            frame.setIconImage(image);
        }
    }
}
