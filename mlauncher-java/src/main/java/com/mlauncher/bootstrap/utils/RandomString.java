/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils;

import java.nio.charset.StandardCharsets;
import java.util.Random;

public class RandomString {
    public static String getAlphaNumericString(int n) {
        byte[] array = new byte[256];
        new Random().nextBytes(array);
        String randomString = new String(array, StandardCharsets.UTF_8);
        StringBuilder builder = new StringBuilder();
        for (int k = 0; k < randomString.length(); ++k) {
            char ch = randomString.charAt(k);
            if (!(ch >= 'a' && ch <= 'z' || ch >= 'A' && ch <= 'Z') && (ch < '0' || ch > '9') || n <= 0) continue;
            builder.append(ch);
            --n;
        }
        return builder.toString();
    }
}
