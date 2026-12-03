import unittest
from setup_wizard import collect_status, checklist, validate_bootstrap_username, env_flags

class SetupWizardUnitTests(unittest.TestCase):
    def test_username(self):
        self.assertEqual(validate_bootstrap_username(" admin "), "admin")
        with self.assertRaises(ValueError):
            validate_bootstrap_username("bad name")
        with self.assertRaises(ValueError):
            validate_bootstrap_username("")

    def test_status_without_schema(self):
        status = collect_status(None, False)
        self.assertFalse(status["schema_ready"])
        self.assertFalse(status["admin_exists"])
        self.assertEqual(status["next_step"], "wait_schema")
        self.assertIn("radius_bind_ip", status["flags"])

    def test_checklist_order(self):
        status = collect_status(None, False)
        steps = checklist(None, status)
        self.assertEqual(steps[0]["id"], "schema")
        self.assertFalse(steps[0]["done"])
        self.assertTrue(any(s["id"] == "admin" for s in steps))

    def test_env_flags_shape(self):
        flags = env_flags()
        self.assertIn("radius_enable_nas", flags)
        self.assertIn("coa_enabled", flags)

if __name__ == "__main__":
    unittest.main()
