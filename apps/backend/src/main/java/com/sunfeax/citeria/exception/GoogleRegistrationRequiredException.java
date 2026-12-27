package com.sunfeax.citeria.exception;

public class GoogleRegistrationRequiredException extends RuntimeException {

    public GoogleRegistrationRequiredException(String email) {
        super("There is no Citeria account for " + email + " yet.");
    }
}
