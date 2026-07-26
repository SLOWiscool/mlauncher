/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap;

import com.mlauncher.bootstrap.ui.IController;

public interface IUserInterface {
    public void initializeFrame();

    public void hideFrame();

    public IController getController();
}
