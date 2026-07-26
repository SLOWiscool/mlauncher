/*
 * Decompiled with CFR 0.152.
 * 
 * Could not load the following classes:
 *  org.jetbrains.annotations.Contract
 *  org.jetbrains.annotations.NotNull
 */
package com.mlauncher.bootstrap.utils;

import com.skmedix.bootstrap.internal.json.JSONObject;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URL;
import java.net.URLConnection;
import java.util.Optional;


import com.mlauncher.bootstrap.Log;
import com.mlauncher.bootstrap.downloader.Downloader;
import com.mlauncher.bootstrap.ui.swing.AlertUtils;
import com.mlauncher.bootstrap.utils.IOUtils;

public class URLUtils {
    public static Optional<String> getStringFromURL(URL url, boolean showError) {
        try (InputStream inputStream = URLUtils.makeConnection(url)) {
            return Optional.of(IOUtils.toString(inputStream));
        }
        catch (Exception e) {
            Log.error("Error while reading from URL", e);
            if (showError) {
                AlertUtils.displayException("Error while reading from URL", e);
                Downloader.suggestHelp(e);
            }
            return Optional.empty();
        }
    }

    public static Optional<JSONObject> getJSONFromURL(URL url) {
        return URLUtils.getStringFromURL(url, true).map(JSONObject::new);
    }

    public static Optional<JSONObject> getJSONFromURL(URL url, boolean showError) {
        return URLUtils.getStringFromURL(url, showError).map(JSONObject::new);
    }

    
    
    public static URI constantURI(String input) {
        try {
            return new URI(input);
        }
        catch (URISyntaxException e) {
            throw new Error(e);
        }
    }

    
    
    public static URL constantURL(String input) {
        try {
            return new URL(input);
        }
        catch (MalformedURLException e) {
            throw new Error(e);
        }
    }

    public static InputStream makeConnection(URL url) throws IOException {
        URLConnection conn = url.openConnection();
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(60000);
        return conn.getInputStream();
    }

    public static boolean testConnection(URL url) {
        try {
            URLConnection conn = url.openConnection();
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            try (InputStream is = conn.getInputStream()) {
                return is.read() != -1;
            }
        }
        catch (Exception e) {
            return false;
        }
    }
}
