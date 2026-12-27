package com.apcanario.fnt;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class OutNameTest {

    @Test
    public void aGoodNameStays() {
        assertEquals("Letter-Mine-1-K3X.ttf", OutName.clean("Letter-Mine-1-K3X.ttf"));
        assertEquals("câmara.ttf", OutName.clean("câmara.ttf"));
    }

    @Test
    public void noPathComesThrough() {
        assertEquals("_.._x.ttf", OutName.clean("../../x.ttf"));
        assertEquals("_data_x.ttf", OutName.clean("/data/x.ttf"));
        assertEquals("a_b.ttf", OutName.clean("a\\b.ttf"));
    }

    @Test
    public void nothingIsNoName() {
        assertNull(OutName.clean(null));
        assertNull(OutName.clean("  "));
        assertNull(OutName.clean(".."));
    }

    @Test
    public void aLongNameKeepsItsEnd() {
        String s = OutName.clean("x".repeat(300) + ".ttf");
        assertEquals(OutName.MOST, s.length());
        assertEquals(".ttf", s.substring(OutName.MOST - 4));
    }
}
