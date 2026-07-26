/*
 * Decompiled with CFR 0.152.
 * 
 * Could not load the following classes:
 *  org.jetbrains.annotations.NotNull
 */
package com.mlauncher.bootstrap;

import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.PrintStream;

import com.mlauncher.bootstrap.utils.StringUtils;

public class Log {
    private static PrintStream consoleOutput = System.out;

    public static void println(String string) {
        Log.printer("[ML Updater] " + string);
    }

    public static void info(String string) {
        Log.println(string);
    }

    public static void warn(String string) {
        Log.printer("[ML Updater] [WARN] " + string);
    }

    public static void error(String string) {
        Log.printer("[ML Updater] [ERROR] " + string);
    }

    public static void error(String string, Throwable ex) {
        Log.printer("[ML Updater] [ERROR] " + string);
        Log.printer("[ML Updater] [ERROR] " + StringUtils.getStackTrace(ex));
    }

    public static void debug(String string) {
    }

    private static void printer(String line) {
        consoleOutput.println(line);
    }

    public static void setLogFile(File file) {
        try {
            consoleOutput = new DualStream(System.out, new PrintStream(new BufferedOutputStream(new FileOutputStream(file))));
        }
        catch (FileNotFoundException e) {
            e.printStackTrace();
        }
        System.setOut(consoleOutput);
    }

    public static class DualStream
    extends PrintStream {
        public final PrintStream consoleOutput;
        public final PrintStream fileOutput;

        public DualStream(PrintStream consoleOutput, PrintStream fileOutput) {
            super(fileOutput, true);
            this.consoleOutput = consoleOutput;
            this.fileOutput = fileOutput;
        }

        @Override
        public void println() {
            this.consoleOutput.println();
            super.println();
        }

        @Override
        public void println(Object output) {
            this.consoleOutput.println(output);
            super.println(output);
        }

        @Override
        public void println(String output) {
            this.consoleOutput.println(output);
            super.println(output);
        }

        @Override
        public PrintStream printf( String output, Object ... variables) {
            this.consoleOutput.printf(output, variables);
            super.printf(output, variables);
            return this;
        }
    }
}
