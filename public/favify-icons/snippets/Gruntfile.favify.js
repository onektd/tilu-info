module.exports = function (grunt) {
  grunt.initConfig({
    copy: {
      favify: {
        expand: true,
        cwd: 'src/assets/',
        src: ['favicon*', 'apple-touch-icon.png', 'icon-*.png', 'site.webmanifest'],
        dest: 'dist/assets/',
      },
    },
  });

  grunt.loadNpmTasks('grunt-contrib-copy');
  grunt.registerTask('icons', ['copy:favify']);
};